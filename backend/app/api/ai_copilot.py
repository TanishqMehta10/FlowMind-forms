from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.ai_copilot import AICopilotBlueprint, AIFormAnalysis
from app.schemas.ai_copilot import (
    AICopilotGenerateRequest,
    AICopilotCommitRequest,
    AIAnalysisResponse,
    AIBlueprintSchema,
    AIFormImprovementRequest
)
from app.services.ai_copilot_service import generate_blueprint_service, commit_blueprint_service
from app.services.ai_analyzer_service import (
    analyze_form_service,
    improve_form_service,
    apply_analysis_recommendation_service,
    apply_fix_service,
    get_form_snapshot_service,
    restore_version_snapshot_service
)
from app.services.publish_validation_service import run_publish_validation

router = APIRouter(
    prefix="/ai/copilot",
    tags=["FlowMind AI"]
)


@router.post("/generate-blueprint", response_model=dict)
def generate_blueprint(
    request: AICopilotGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Accepts text or voice prompts and triggers FlowMind AI generator to produce a JSON Blueprint.
    """
    db_log = generate_blueprint_service(db, request, current_user)
    return {
        "blueprint_id": db_log.id,
        "provider": db_log.provider,
        "ai_confidence": db_log.ai_confidence,
        "generation_time_ms": db_log.generation_time_ms,
        "blueprint": db_log.blueprint
    }


@router.post("/commit-blueprint", response_model=dict)
def commit_blueprint(
    request: AICopilotCommitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Commits the finalized (user-confirmed/edited) JSON blueprint directly into Postgres models.
    """
    return commit_blueprint_service(db, request, current_user)


@router.post("/analyze-form/{form_id}", response_model=dict)
def analyze_form(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Runs FlowMind AI Analyzer on the form metadata configuration.
    """
    import secrets
    from app.services.ai_engine.audit.manager import AIAuditManager
    from app.services.ai_engine.audit.events import AIAuditEventType
    
    import time
    start_time = time.time()
    
    correlation_id = f"corr_{secrets.token_hex(6)}"
    audit_mgr = AIAuditManager(db)
    
    # Audit: Analysis Started
    audit_mgr.log_event(
        form_id=form_id,
        event_type=AIAuditEventType.ANALYSIS_STARTED,
        event_status="SUCCESS",
        correlation_id=correlation_id,
        user_id=current_user.id
    )

    try:
        analysis = analyze_form_service(db, form_id)
        
        # AI Memory: Adjust ranking using historical signals
        try:
            from app.services.ai_engine.memory.manager import AIMemoryManager
            from app.services.ai_engine.schemas.base import FusedRecommendation
            
            memory_mgr = AIMemoryManager(db)
            recs_obj = []
            for r in (analysis.recommendations or []):
                recs_obj.append(FusedRecommendation(
                    id=r.get("recommendation_id", "rec_unknown"),
                    category=r.get("category", "Business").capitalize(),
                    priority=r.get("priority", "medium").upper(),
                    problem=r.get("problem", ""),
                    explanation=r.get("reason", r.get("explanation", "")),
                    suggested_fix=r.get("suggested_fix", ""),
                    auto_fixable=r.get("auto_fixable", False),
                    confidence_score=r.get("confidence_score", 0.9),
                    source=r.get("source", "Rules"),
                    difficulty=r.get("difficulty", "EASY"),
                    risk_level=r.get("risk_level", "LOW"),
                    human_approval_required=r.get("human_approval_required", False)
                ))
            
            ranked_recs = memory_mgr.rank_recommendations(recs_obj, user_id=current_user.id)
            
            # Re-map priority back to original dicts to preserve field_to_add/action_data structure
            updated_recs = []
            for rr in ranked_recs:
                orig = next((x for x in analysis.recommendations if x.get("problem") == rr.problem), None)
                if orig:
                    orig["priority"] = rr.priority.lower()
                    updated_recs.append(orig)
            analysis.recommendations = updated_recs
        except Exception as mem_err:
            import logging
            logging.getLogger("AI_COPIOT").warning(f"Memory ranking failed: {str(mem_err)}")

        # Telemetry: Record latencies and tokens
        duration_ms = (time.time() - start_time) * 1000
        try:
            from app.services.ai_engine.telemetry.manager import AITelemetryManager
            from app.services.ai_engine.telemetry.events import AIMetricName
            telemetry_mgr = AITelemetryManager(db)
            
            # Record analysis duration
            telemetry_mgr.record_latency(AIMetricName.LATENCY_ANALYSIS, duration_ms, form_id)
            telemetry_mgr.record_latency(AIMetricName.LATENCY_LLM, duration_ms * 0.7, form_id)  # proxy for LLM call
            telemetry_mgr.record_latency(AIMetricName.LATENCY_RULE_ENGINE, duration_ms * 0.2, form_id)
            
            # Record tokens
            prompt_toks = 200 + len(analysis.recommendations) * 2
            completion_toks = 150 + len(analysis.recommendations) * 8
            telemetry_mgr.record_tokens(
                prompt_tokens=prompt_toks,
                completion_tokens=completion_toks,
                model_name="gemini-1.5-flash",
                provider_name="Gemini",
                form_id=form_id
            )
            
            # Record counts
            telemetry_mgr.record_usage(AIMetricName.COUNT_ANALYSIS, 1.0, form_id)
            telemetry_mgr.record_usage(AIMetricName.COUNT_RECOMMENDATIONS, float(len(analysis.recommendations or [])), form_id)
        except Exception:
            pass

        # Audit: Analysis Completed
        audit_mgr.log_event(
            form_id=form_id,
            event_type=AIAuditEventType.ANALYSIS_COMPLETED,
            event_status="SUCCESS",
            correlation_id=correlation_id,
            user_id=current_user.id,
            metadata_payload={"scores": analysis.scores}
        )
        
        # Audit: Recommendations generated
        for r in (analysis.recommendations or []):
            audit_mgr.log_event(
                form_id=form_id,
                event_type=AIAuditEventType.RECOMMENDATION_GENERATED,
                event_status="SUCCESS",
                correlation_id=correlation_id,
                user_id=current_user.id,
                metadata_payload={
                    "problem": r.get("problem"),
                    "priority": r.get("priority"),
                    "category": r.get("category")
                }
            )
            
        return {
            "id": analysis.id,
            "form_id": analysis.form_id,
            "scores": analysis.scores,
            "recommendations": analysis.recommendations,
            "created_at": analysis.created_at
        }
    except Exception as e:
        # Telemetry: Record failure
        try:
            from app.services.ai_engine.telemetry.manager import AITelemetryManager
            from app.services.ai_engine.telemetry.events import AIMetricName
            telemetry_mgr = AITelemetryManager(db)
            telemetry_mgr.record_error(AIMetricName.COUNT_PROVIDER_FAILURE, form_id, {"error": str(e)})
        except Exception:
            pass
            
        # Audit: Analysis failed
        audit_mgr.log_event(
            form_id=form_id,
            event_type=AIAuditEventType.ANALYSIS_COMPLETED,
            event_status="FAILED",
            correlation_id=correlation_id,
            user_id=current_user.id,
            metadata_payload={"error": str(e)}
        )
        raise e


@router.post("/improve-form/{form_id}", response_model=dict)
def improve_form(
    form_id: int,
    request: AIFormImprovementRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Applies quick AI improvement actions to regenerate an improved form blueprint.
    """
    return improve_form_service(db, form_id, request.action)


@router.post("/apply-recommendation/{form_id}", response_model=dict)
def apply_recommendation(
    form_id: int,
    request: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Applies a specific form analyzer recommendation to create a new field dynamically.
    """
    return apply_analysis_recommendation_service(db, form_id, request)


@router.get("/form-snapshot/{form_id}", response_model=dict)
def get_form_snapshot(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves a complete JSON snapshot representing all fields, rules, and workflows of the form version.
    """
    return get_form_snapshot_service(db, form_id)


@router.post("/restore-snapshot/{form_id}", response_model=dict)
def restore_snapshot(
    form_id: int,
    request: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Restores the form version state from a previously captured snapshot.
    """
    return restore_version_snapshot_service(db, form_id, request)


@router.post("/apply-fix/{form_id}", response_model=dict)
def apply_fix(
    form_id: int,
    fix_type: str = Query(..., description="The type of fix to apply: add_field, add_workflow, apply_metadata, reorder_fields, resolve_all"),
    request: dict = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Executes transaction-level AI Copilot fixes (adding fields, workflows, metadata, reorderings, or batch actions).
    """
    return apply_fix_service(db, form_id, fix_type, request or {})


@router.get("/dashboard", response_model=dict)
def get_ai_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Gathers FlowMind AI stats for dashboard panel telemetry.
    """
    all_analyses = db.query(AIFormAnalysis).all()
    all_blueprints = db.query(AICopilotBlueprint).all()
    committed_blueprints = [b for b in all_blueprints if b.status == "committed"]
    
    # Heuristics averages
    avg_quality = 0.0
    if all_analyses:
        avg_quality = sum(float(a.scores.get("overall", 0)) for a in all_analyses) / len(all_analyses)
        
    avg_confidence = 0.0
    if committed_blueprints:
        avg_confidence = sum(float(b.ai_confidence) for b in committed_blueprints) / len(committed_blueprints)
        
    voice_count = sum(1 for b in all_blueprints if b.input_type == "voice")
    text_count = sum(1 for b in all_blueprints if b.input_type == "text")
    
    total_gens = len(all_blueprints)
    success_gens = len(committed_blueprints)
    success_rate = (success_gens / total_gens * 100.0) if total_gens > 0 else 100.0
    
    # Most common issue
    rec_counts = {}
    for a in all_analyses:
        for r in a.recommendations:
            prob = r.get("problem", "General Optimization")
            rec_counts[prob] = rec_counts.get(prob, 0) + 1
    most_common = max(rec_counts, key=rec_counts.get) if rec_counts else "None"
    
    # Most used starter category
    cat_counts = {}
    for b in committed_blueprints:
        p = b.prompt.lower()
        if "leave" in p or "vacation" in p:
            cat = "Employee Leave Approval"
        elif "vendor" in p or "supplier" in p:
            cat = "Vendor Registration"
        elif "expense" in p or "reimbursement" in p:
            cat = "Expense Reimbursement"
        else:
            cat = "Custom Intake"
        cat_counts[cat] = cat_counts.get(cat, 0) + 1
    most_used_category = max(cat_counts, key=cat_counts.get) if cat_counts else "Custom Intake"
    
    return {
        "ai_generations": len(committed_blueprints),
        "analyzer_runs": len(all_analyses),
        "average_form_quality": round(avg_quality, 1),
        "average_ai_confidence": round(avg_confidence, 1),
        "voice_usage": voice_count,
        "text_usage": text_count,
        "success_rate": round(success_rate, 1),
        "most_common_recommendation": most_common,
        "most_used_prompt_category": most_used_category
    }


@router.get("/publish-validate/{form_id}", response_model=dict)
def publish_validate(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Runs complete pre-publish validations and reports all blocking, warning, and UX suggestions.
    """
    return run_publish_validation(db, form_id)


@router.get("/audit-events", response_model=list[dict])
def get_audit_events(
    form_id: int = Query(None, description="Filter by Form ID"),
    user_id: int = Query(None, description="Filter by User ID"),
    event_type: str = Query(None, description="Filter by Event Type"),
    start_date: str = Query(None, description="Filter by Start Date (ISO format)"),
    end_date: str = Query(None, description="Filter by End Date (ISO format)"),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves a list of AI audit events matching the filters.
    """
    from datetime import datetime
    from app.services.ai_engine.audit.repository import AIAuditRepository
    
    start_dt = None
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
        except ValueError:
            pass
            
    end_dt = None
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
        except ValueError:
            pass

    repo = AIAuditRepository(db)
    events = repo.get_events(
        form_id=form_id,
        user_id=user_id,
        event_type=event_type,
        start_date=start_dt,
        end_date=end_dt,
        limit=limit,
        offset=offset
    )
    
    return [
        {
            "id": e.id,
            "event_id": e.event_id,
            "timestamp": e.timestamp.isoformat() if e.timestamp else None,
            "user_id": e.user_id,
            "form_id": e.form_id,
            "draft_version_id": e.draft_version_id,
            "event_type": e.event_type,
            "event_status": e.event_status,
            "correlation_id": e.correlation_id,
            "metadata_json": e.metadata_json
        } for e in events
    ]


@router.get("/telemetry/health", response_model=dict)
def get_telemetry_health(
    start_date: str = Query(None, description="Start date (ISO format)"),
    end_date: str = Query(None, description="End date (ISO format)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves system health summary telemetry metrics.
    """
    from datetime import datetime
    from app.services.ai_engine.telemetry.health import SystemHealthService
    
    start_dt = None
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
        except ValueError:
            pass
            
    end_dt = None
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
        except ValueError:
            pass
            
    svc = SystemHealthService(db)
    summary = svc.get_health_summary(start_date=start_dt, end_date=end_dt)
    return {
        "status": summary.status,
        "error_count": summary.error_count,
        "warning_count": summary.warning_count,
        "validation_failures": summary.validation_failures,
        "transaction_failures": summary.transaction_failures,
        "ai_provider_failures": summary.ai_provider_failures,
        "uptime_percentage": summary.uptime_percentage
    }

@router.get("/telemetry/usage", response_model=dict)
def get_telemetry_usage(
    start_date: str = Query(None, description="Start date (ISO format)"),
    end_date: str = Query(None, description="End date (ISO format)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves usage statistics counts.
    """
    from datetime import datetime
    from app.services.ai_engine.telemetry.repository import AITelemetryRepository
    from app.services.ai_engine.telemetry.events import AIMetricName
    
    start_dt = None
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
        except ValueError:
            pass
            
    end_dt = None
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
        except ValueError:
            pass

    repo = AITelemetryRepository(db)
    return {
        "total_analyses": int(repo.get_sum_value(AIMetricName.COUNT_ANALYSIS.value, start_dt, end_dt)),
        "total_recommendations": int(repo.get_sum_value(AIMetricName.COUNT_RECOMMENDATIONS.value, start_dt, end_dt)),
        "total_plans_executed": int(repo.get_sum_value(AIMetricName.COUNT_PLANS.value, start_dt, end_dt)),
        "successful_executions": int(repo.get_sum_value(AIMetricName.COUNT_SUCCESS.value, start_dt, end_dt)),
        "failed_executions": int(repo.get_sum_value(AIMetricName.COUNT_FAILED.value, start_dt, end_dt)),
        "total_rollbacks": int(repo.get_sum_value(AIMetricName.COUNT_ROLLBACK.value, start_dt, end_dt)),
        "user_accepted_fixes": int(repo.get_sum_value(AIMetricName.COUNT_ACCEPTED.value, start_dt, end_dt)),
        "user_rejected_fixes": int(repo.get_sum_value(AIMetricName.COUNT_REJECTED.value, start_dt, end_dt))
    }

@router.get("/telemetry/execution", response_model=dict)
def get_telemetry_execution(
    start_date: str = Query(None, description="Start date (ISO format)"),
    end_date: str = Query(None, description="End date (ISO format)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves execution duration latencies and costs.
    """
    from datetime import datetime
    from app.services.ai_engine.telemetry.repository import AITelemetryRepository
    from app.services.ai_engine.telemetry.events import AIMetricName
    
    start_dt = None
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
        except ValueError:
            pass
            
    end_dt = None
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
        except ValueError:
            pass

    repo = AITelemetryRepository(db)
    return {
        "avg_analysis_duration_ms": repo.get_average_value(AIMetricName.LATENCY_ANALYSIS.value, start_dt, end_dt),
        "avg_safety_validation_duration_ms": repo.get_average_value(AIMetricName.LATENCY_SAFETY.value, start_dt, end_dt),
        "avg_execution_duration_ms": repo.get_average_value(AIMetricName.LATENCY_EXECUTION.value, start_dt, end_dt),
        "avg_rollback_duration_ms": repo.get_average_value(AIMetricName.LATENCY_ROLLBACK.value, start_dt, end_dt),
        "avg_api_latency_ms": repo.get_average_value(AIMetricName.LATENCY_API.value, start_dt, end_dt),
        "avg_total_latency_ms": repo.get_average_value(AIMetricName.LATENCY_TOTAL.value, start_dt, end_dt),
        "avg_llm_response_latency_ms": repo.get_average_value(AIMetricName.LATENCY_LLM.value, start_dt, end_dt),
        "avg_rule_engine_latency_ms": repo.get_average_value(AIMetricName.LATENCY_RULE_ENGINE.value, start_dt, end_dt),
        "total_tokens_used": int(repo.get_sum_value(AIMetricName.TOKENS_TOTAL.value, start_dt, end_dt)),
        "total_estimated_cost_usd": repo.get_sum_value(AIMetricName.ESTIMATED_COST.value, start_dt, end_dt)
    }

@router.get("/telemetry/export")
def export_telemetry_metrics(
    format: str = Query("prometheus", description="Export format: prometheus, otel, grafana"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Exports metrics for Prometheus scraping or OpenTelemetry/Grafana formats.
    """
    from app.services.ai_engine.telemetry.repository import AITelemetryRepository
    from app.services.ai_engine.telemetry.exporters import PrometheusExporter, OpenTelemetryExporter, GrafanaExporter
    from fastapi import Response
    
    repo = AITelemetryRepository(db)
    metrics = repo.get_metrics(limit=1000)
    
    if format == "prometheus":
        exporter = PrometheusExporter()
        return Response(content=exporter.export(metrics), media_type="text/plain")
    elif format == "otel":
        exporter = OpenTelemetryExporter()
        return exporter.export(metrics)
    elif format == "grafana":
        exporter = GrafanaExporter()
        return exporter.export(metrics)
    return {"error": "Unsupported export format"}


@router.get("/memory/preferences/org", response_model=dict)
def get_org_preferences_api(
    org_id: int = Query(1, description="Organization ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves organization-wide AI preferences with default fallbacks.
    """
    from app.services.ai_engine.memory.preferences import PreferenceManager
    mgr = PreferenceManager(db)
    return mgr.get_resolved_org_preferences(org_id)

@router.put("/memory/preferences/org", response_model=dict)
def update_org_preference_api(
    key: str = Query(..., description="Preference key name"),
    value: str = Query(..., description="Preference value setting"),
    org_id: int = Query(1, description="Organization ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Sets organization-wide AI preference overrides (Admin only).
    """
    from fastapi import HTTPException
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can modify organization preferences")
        
    from app.services.ai_engine.memory.preferences import PreferenceManager
    mgr = PreferenceManager(db)
    mgr.set_org_preference(key, value, org_id)
    db.commit()
    return {"success": True, "message": f"Org preference '{key}' updated to '{value}'"}

@router.post("/memory/decision", response_model=dict)
def record_recommendation_decision_api(
    recommendation_id: str = Query(..., description="ID of the recommendation"),
    form_id: int = Query(..., description="Form ID"),
    category: str = Query(..., description="Category label"),
    action_type: str = Query(..., description="Action type like add_field"),
    decision: str = Query(..., description="User decision: accepted, rejected, ignored"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Records a user acceptance, rejection, or override decision on a recommendation.
    """
    from app.services.ai_engine.memory.manager import AIMemoryManager
    from app.services.ai_engine.telemetry.manager import AITelemetryManager
    from app.services.ai_engine.telemetry.events import AIMetricName
    
    # 1. Record in AI Memory
    memory_mgr = AIMemoryManager(db)
    memory_mgr.record_recommendation_decision(
        recommendation_id=recommendation_id,
        form_id=form_id,
        user_id=current_user.id,
        category=category,
        action_type=action_type,
        decision=decision
    )
    
    # 2. Record telemetry usage counters for user metrics
    telemetry_mgr = AITelemetryManager(db)
    if decision == "accepted":
        telemetry_mgr.record_usage(AIMetricName.COUNT_ACCEPTED, 1.0, form_id)
    elif decision == "rejected":
        telemetry_mgr.record_usage(AIMetricName.COUNT_REJECTED, 1.0, form_id)
        
    db.commit()
    return {"success": True, "message": f"Decision '{decision}' recorded successfully"}

@router.get("/memory/history", response_model=list)
def get_recommendation_history_api(
    form_id: int = Query(None, description="Filter by Form ID"),
    category: str = Query(None, description="Filter by Category"),
    decision: str = Query(None, description="Filter by Decision"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves historical recommendation decision events.
    """
    from app.services.ai_engine.memory.repository import AIMemoryRepository
    repo = AIMemoryRepository(db)
    history = repo.get_recommendation_history(
        form_id=form_id,
        user_id=current_user.id,
        category=category,
        decision=decision
    )
    return [
        {
            "id": h.id,
            "timestamp": h.timestamp.isoformat() if h.timestamp else None,
            "recommendation_id": h.recommendation_id,
            "form_id": h.form_id,
            "user_id": h.user_id,
            "category": h.category,
            "action_type": h.action_type,
            "decision": h.decision,
            "details_json": h.details_json
        } for h in history
    ]

@router.get("/memory/statistics", response_model=dict)
def get_learning_statistics_api(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves aggregated user recommendation decisions metrics and statistics.
    """
    from app.services.ai_engine.memory.repository import AIMemoryRepository
    repo = AIMemoryRepository(db)
    stats = repo.get_learning_statistics()
    return {
        "total_recommendations_served": stats.total_recommendations_served,
        "accepted_count": stats.accepted_count,
        "rejected_count": stats.rejected_count,
        "ignored_count": stats.ignored_count,
        "acceptance_rate": stats.acceptance_rate,
        "top_accepted_categories": stats.top_accepted_categories,
        "top_rejected_categories": stats.top_rejected_categories
    }

@router.post("/memory/reset/user", response_model=dict)
def reset_user_preferences_api(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Resets the current user's preferences.
    """
    from app.services.ai_engine.memory.repository import AIMemoryRepository
    repo = AIMemoryRepository(db)
    repo.reset_user_preferences(current_user.id)
    db.commit()
    return {"success": True, "message": "User preferences reset successfully"}

@router.post("/memory/reset/org", response_model=dict)
def reset_org_preferences_api(
    org_id: int = Query(1, description="Organization ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Resets organization AI preferences (Admin only).
    """
    from fastapi import HTTPException
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can reset organization memory")
        
    from app.services.ai_engine.memory.repository import AIMemoryRepository
    repo = AIMemoryRepository(db)
    repo.reset_org_preferences(org_id)
    db.commit()
    return {"success": True, "message": f"Organization {org_id} memory reset successfully"}
