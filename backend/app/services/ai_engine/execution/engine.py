import time
from sqlalchemy.orm import Session
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.workflow import WorkflowDefinition
from app.services.ai_engine.safety.base import SafetyValidationReport
from app.services.ai_engine.execution.context import ExecutionContext
from app.services.ai_engine.execution.transaction_manager import TransactionManager
from app.services.ai_engine.execution.version_manager import VersionManager
from app.services.ai_engine.execution.rollback_manager import RollbackManager
from app.services.ai_engine.execution.diff_generator import DiffGenerator
from app.services.ai_engine.execution.executor import PatchExecutor
from app.services.ai_engine.execution.exceptions import ExecutionError, ValidationError
from app.services.ai_engine.rules import DeterministicRuleEngine

class ExecutionEngine:
    """
    Production-grade AI Execution Engine.
    Executes validated fix plans transactionally, drafting versions and generating diffs.
    Guarantees absolute consistency through automatic rollback controls.
    """
    def __init__(self, db: Session):
        self.db = db
        self.tx_manager = TransactionManager(db)
        self.version_manager = VersionManager(db)
        self.rollback_manager = RollbackManager(self.tx_manager)
        self.diff_generator = DiffGenerator()
        self.executor = PatchExecutor(db)
        self.rule_engine = DeterministicRuleEngine()

    def execute(
        self,
        form_id: int,
        execution_plan: dict,
        safety_report: SafetyValidationReport,
        user_id: int | None = None
    ) -> dict:
        """
        Executes the plan steps sequentially on a newly created draft version.
        Rolls back all changes on failure.
        """
        start_time = time.time()
        
        from app.services.ai_engine.audit.manager import AIAuditManager
        from app.services.ai_engine.audit.events import AIAuditEventType
        audit_mgr = AIAuditManager(self.db)
        plan_id = execution_plan.get("plan_id", "plan_unknown")
        
        # Audit: Execution Started
        audit_mgr.log_event(
            form_id=form_id,
            event_type=AIAuditEventType.EXECUTION_STARTED,
            event_status="SUCCESS",
            correlation_id=plan_id,
            user_id=user_id
        )

        # 1. Gated by Safety Validation Report
        if safety_report.overall_status != "PASSED":
            audit_mgr.log_event(
                form_id=form_id,
                event_type=AIAuditEventType.EXECUTION_STARTED,
                event_status="FAILED",
                correlation_id=plan_id,
                user_id=user_id,
                metadata_payload={"reason": "Safety Validation checks failed."}
            )
            return {
                "status": "FAILED",
                "draft_version_id": None,
                "executed_steps": [],
                "skipped_steps": [s.get("step_id") for s in execution_plan.get("steps", [])],
                "rollback_status": "NONE",
                "execution_time_ms": (time.time() - start_time) * 1000,
                "generated_diff": {},
                "message": "Execution blocked: plan did not pass Safety Validation checks."
            }

        context = ExecutionContext(plan_id, form_id)
        
        # Capture current snapshot state (before changes)
        before_snapshot = self._build_snapshot(form_id)
        context.before_snapshot = before_snapshot

        try:
            # 2. Acquire transaction lock on Form row
            self.tx_manager.begin()
            self.tx_manager.acquire_lock(Form, form_id)

            # 3. Create Draft Version by cloning published version
            draft_version, key_mapping, draft_wf = self.version_manager.create_draft_version(form_id)
            context.draft_version_id = draft_version.id
            draft_wf_id = draft_wf.id if draft_wf else None

            # Audit: Draft Version Created
            audit_mgr.log_event(
                form_id=form_id,
                event_type=AIAuditEventType.DRAFT_VERSION_CREATED,
                event_status="SUCCESS",
                correlation_id=plan_id,
                user_id=user_id,
                draft_version_id=draft_version.id
            )

            # 4. Sequentially execute steps
            steps = execution_plan.get("steps", [])
            for idx, s in enumerate(steps):
                step_id = s.get("step_id")
                try:
                    self.executor.execute_step(
                        step=s,
                        draft_version_id=draft_version.id,
                        key_mapping=key_mapping,
                        draft_workflow_id=draft_wf_id
                    )
                    context.executed_steps.append(step_id)
                except Exception as ex:
                    # Gather skipped steps
                    skipped = [step.get("step_id") for step in steps if step.get("step_id") not in context.executed_steps]
                    context.skipped_steps = skipped
                    raise ExecutionError(f"Step {step_id} execution crashed: {ex}") from ex

            # 5. Post-Execution validation check
            after_snapshot = self._build_snapshot(form_id, version_id=draft_version.id)
            context.after_snapshot = after_snapshot
            
            violations = self.rule_engine.analyze(after_snapshot)
            criticals = [v for v in violations if v.severity in {"CRITICAL", "HIGH"}]
            if criticals:
                raise ValidationError(f"Post-execution constraint validation failed: {criticals[0].problem}")

            # 6. Generate structured Diff report
            diff = self.diff_generator.generate_diff(before_snapshot, after_snapshot)

            # 7. Commit changes transactionally
            self.tx_manager.commit()
            
            # Audit: Execution Completed
            audit_mgr.log_event(
                form_id=form_id,
                event_type=AIAuditEventType.EXECUTION_COMPLETED,
                event_status="SUCCESS",
                correlation_id=plan_id,
                user_id=user_id,
                draft_version_id=draft_version.id,
                metadata_payload={"diff": diff}
            )

            execution_time = (time.time() - start_time) * 1000
            
            # Telemetry Logging
            try:
                from app.services.ai_engine.telemetry.manager import AITelemetryManager
                from app.services.ai_engine.telemetry.events import AIMetricName
                telemetry_mgr = AITelemetryManager(self.db)
                telemetry_mgr.record_latency(AIMetricName.LATENCY_EXECUTION, execution_time, form_id, {"plan_id": plan_id})
                telemetry_mgr.record_usage(AIMetricName.COUNT_SUCCESS, 1.0, form_id)
            except Exception:
                pass

            return {
                "status": "SUCCESS",
                "draft_version_id": draft_version.id,
                "executed_steps": context.executed_steps,
                "skipped_steps": [],
                "rollback_status": "NONE",
                "execution_time_ms": execution_time,
                "generated_diff": diff,
                "message": "AI changes executed successfully. New draft version created."
            }

        except Exception as e:
            # Audit: Rollback Triggered
            audit_mgr.log_event(
                form_id=form_id,
                event_type=AIAuditEventType.ROLLBACK_TRIGGERED,
                event_status="SUCCESS",
                correlation_id=plan_id,
                user_id=user_id,
                draft_version_id=context.draft_version_id,
                metadata_payload={"error": str(e)}
            )

            # 8. Automatic rollback on exception
            self.rollback_manager.rollback_execution(context)
            
            # Audit: Rollback Completed
            audit_mgr.log_event(
                form_id=form_id,
                event_type=AIAuditEventType.ROLLBACK_COMPLETED,
                event_status="SUCCESS",
                correlation_id=plan_id,
                user_id=user_id,
                draft_version_id=context.draft_version_id
            )

            # Audit: Execution Completed with failure status
            audit_mgr.log_event(
                form_id=form_id,
                event_type=AIAuditEventType.EXECUTION_COMPLETED,
                event_status="FAILED",
                correlation_id=plan_id,
                user_id=user_id,
                metadata_payload={"error": str(e)}
            )

            execution_time = (time.time() - start_time) * 1000
            
            # Telemetry Logging
            try:
                from app.services.ai_engine.telemetry.manager import AITelemetryManager
                from app.services.ai_engine.telemetry.events import AIMetricName
                telemetry_mgr = AITelemetryManager(self.db)
                telemetry_mgr.record_latency(AIMetricName.LATENCY_EXECUTION, execution_time, form_id, {"plan_id": plan_id})
                telemetry_mgr.record_usage(AIMetricName.COUNT_FAILED, 1.0, form_id)
                telemetry_mgr.record_usage(AIMetricName.COUNT_ROLLBACK, 1.0, form_id)
                telemetry_mgr.record_error(AIMetricName.COUNT_TRANSACTION_FAILURE, form_id, {"error": str(e)})
            except Exception:
                pass

            return {
                "status": "FAILED",
                "draft_version_id": None,
                "executed_steps": context.executed_steps,
                "skipped_steps": context.skipped_steps,
                "rollback_status": context.rollback_status,
                "execution_time_ms": execution_time,
                "generated_diff": {},
                "message": f"Execution crashed; rolled back transaction. Reason: {str(e)}"
            }

    def _build_snapshot(self, form_id: int, version_id: int | None = None) -> dict:
        """
        Builds a state snapshot dict representation from active database models.
        """
        if version_id:
            version = self.db.query(FormVersion).filter(FormVersion.id == version_id).first()
        else:
            version = (
                self.db.query(FormVersion)
                .filter(FormVersion.form_id == form_id)
                .order_by(FormVersion.version_number.desc())
                .first()
            )
            
        fields_list = []
        rules_list = []
        
        if version:
            for f in version.fields:
                fields_list.append({
                    "label": f.label or "",
                    "field_key": f.field_key or "",
                    "field_type": f.field_type or "",
                    "is_required": f.is_required if f.is_required is not None else False,
                    "placeholder": f.placeholder or "",
                    "default_value": f.default_value or "",
                    "sort_order": f.sort_order or 0,
                    "options": [{"label": o.label or "", "value": o.value or ""} for o in f.options]
                })
            for r in version.rules:
                rules_list.append({
                    "source_field_key": r.source_field_key,
                    "target_field_key": r.target_field_key,
                    "operator": r.operator,
                    "comparison_value": r.comparison_value,
                    "action_type": r.action_type,
                    "execution_order": r.execution_order,
                    "is_active": r.is_active
                })
                
        # Query workflow definition
        wf = (
            self.db.query(WorkflowDefinition)
            .filter(WorkflowDefinition.form_id == form_id)
            .order_by(WorkflowDefinition.version_number.desc())
            .first()
        )
            
        wf_dict = None
        if wf:
            wf_dict = {
                "name": wf.name,
                "description": wf.description,
                "steps": [
                    {
                        "name": s.name,
                        "step_type": s.step_type,
                        "assignee_type": s.assignee_type,
                        "assigned_role": s.assigned_role,
                        "step_order": s.step_order
                    }
                    for s in wf.steps if s.is_active
                ]
            }
            
        return {
            "title": "Form",
            "fields": fields_list,
            "rules": rules_list,
            "workflow": wf_dict
        }
