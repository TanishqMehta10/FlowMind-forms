class ExecutionContext:
    """
    State context tracking a single execution plan run.
    """
    def __init__(self, plan_id: str, form_id: int):
        self.plan_id = plan_id
        self.form_id = form_id
        self.executed_steps: list[str] = []
        self.skipped_steps: list[str] = []
        self.rollback_status = "NONE"
        self.before_snapshot: dict = {}
        self.after_snapshot: dict = {}
        self.draft_version_id: int | None = None
