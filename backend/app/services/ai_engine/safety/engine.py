from app.services.ai_engine.safety.base import SafetyValidationResult, SafetyValidationReport
from app.services.ai_engine.safety.registry import registry

# Import validators to trigger registry decorators
from app.services.ai_engine.safety import validators

class SafetyValidationEngine:
    """
    Production-grade Safety Validation Engine.
    Executes in-memory, deterministic security, compliance, permission,
    business, and structural validations on proposed AI execution plans.
    """
    def __init__(self):
        self.validators = registry.get_all_validators()

    def validate_plan(
        self,
        execution_plan: dict,
        form_snapshot: dict,
        workflow_snapshot: dict | None,
        user_context: dict,
        org_context: dict | None = None,
        db = None
    ) -> SafetyValidationReport:
        """
        Runs all registered safety validators against the proposed plan and context.
        Aggregates results, computes dynamic risk levels, and determines approval gates.
        """
        import time
        start_time = time.time()
        if db:
            try:
                from app.services.ai_engine.audit.manager import AIAuditManager
                from app.services.ai_engine.audit.events import AIAuditEventType
                audit_mgr = AIAuditManager(db)
                correlation_id = execution_plan.get("plan_id", "plan_unknown")
                form_id = form_snapshot.get("form_id", 0) or form_snapshot.get("id", 0)
                user_id = user_context.get("user_id")
                audit_mgr.log_event(
                    form_id=form_id,
                    event_type=AIAuditEventType.SAFETY_VALIDATION_STARTED,
                    event_status="SUCCESS",
                    correlation_id=correlation_id,
                    user_id=user_id
                )
            except Exception as audit_err:
                import logging
                logging.getLogger("AI_ENGINE").error(f"Audit log failed in Safety Validation Start: {str(audit_err)}")
        all_results: list[SafetyValidationResult] = []
        
        # 1. Run all validators
        for val in self.validators:
            try:
                results = val.validate(
                    execution_plan=execution_plan,
                    form_snapshot=form_snapshot,
                    workflow_snapshot=workflow_snapshot,
                    user_context=user_context,
                    org_context=org_context
                )
                if results:
                    all_results.extend(results)
            except Exception as e:
                # Log validator crash without failing other checks
                import logging
                logging.getLogger("AI_ENGINE").error(
                    f"Safety validator {val.__class__.__name__} failed: {str(e)}"
                )
                all_results.append(SafetyValidationResult(
                    validator=val.__class__.__name__,
                    status="FAILED",
                    message=f"Validator internal crash error: {str(e)}",
                    severity="CRITICAL",
                    recommendation="Review validator code configurations."
                ))

        # 2. Determine overall status and risk level
        overall_status = "PASSED"
        risk_level = "LOW"
        
        has_critical = any(r.severity == "CRITICAL" and r.status == "FAILED" for r in all_results)
        has_high = any(r.severity == "HIGH" and r.status == "FAILED" for r in all_results)
        has_medium = any(r.severity == "MEDIUM" and r.status == "FAILED" for r in all_results)
        has_warning = any(r.status == "WARNING" or r.status == "FAILED" for r in all_results)

        if has_critical:
            overall_status = "FAILED"
            risk_level = "CRITICAL"
        elif has_high:
            overall_status = "FAILED"
            risk_level = "HIGH"
        elif has_medium:
            overall_status = "FAILED"
            risk_level = "MEDIUM"
        elif has_warning:
            overall_status = "WARNINGS"
            risk_level = "MEDIUM"

        # 3. Determine Human Approval Requirements
        # Auto-approved only for safe UX/placeholder fixes under low risk levels.
        # Manual approval required for security, compliance, workflow steps, or high risk levels.
        human_approval_required = False
        
        if risk_level in {"CRITICAL", "HIGH", "MEDIUM"}:
            human_approval_required = True
            
        for step in execution_plan.get("steps", []):
            target = step.get("target")
            action = step.get("action")
            
            # Workflow updates or critical deletes require admin approval
            if target == "workflow":
                human_approval_required = True
            if action in {"delete_field", "delete_rule"}:
                human_approval_required = True

        if db:
            try:
                from app.services.ai_engine.audit.manager import AIAuditManager
                from app.services.ai_engine.audit.events import AIAuditEventType
                audit_mgr = AIAuditManager(db)
                correlation_id = execution_plan.get("plan_id", "plan_unknown")
                form_id = form_snapshot.get("form_id", 0) or form_snapshot.get("id", 0)
                user_id = user_context.get("user_id")
                audit_mgr.log_event(
                    form_id=form_id,
                    event_type=AIAuditEventType.SAFETY_VALIDATION_COMPLETED,
                    event_status=overall_status,
                    correlation_id=correlation_id,
                    user_id=user_id,
                    metadata_payload={
                        "risk_level": risk_level,
                        "human_approval_required": human_approval_required,
                        "issues_count": len([r for r in all_results if r.status == "FAILED"])
                    }
                )
            except Exception as audit_err:
                import logging
                logging.getLogger("AI_ENGINE").error(f"Audit log failed in Safety Validation End: {str(audit_err)}")

        # Telemetry Logging
        duration_ms = (time.time() - start_time) * 1000
        if db:
            try:
                from app.services.ai_engine.telemetry.manager import AITelemetryManager
                from app.services.ai_engine.telemetry.events import AIMetricName
                telemetry_mgr = AITelemetryManager(db)
                form_id = form_snapshot.get("form_id", 0) or form_snapshot.get("id", 0)
                correlation_id = execution_plan.get("plan_id", "plan_unknown")
                
                telemetry_mgr.record_latency(
                    name=AIMetricName.LATENCY_SAFETY,
                    duration_ms=duration_ms,
                    form_id=form_id,
                    metadata={"correlation_id": correlation_id}
                )
                if overall_status == "FAILED":
                    telemetry_mgr.record_usage(
                        name=AIMetricName.COUNT_VALIDATION_FAILURE,
                        value=1.0,
                        form_id=form_id
                    )
            except Exception:
                pass

        return SafetyValidationReport(
            overall_status=overall_status,
            risk_level=risk_level,
            human_approval_required=human_approval_required,
            validation_results=all_results
        )
