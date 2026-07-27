from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session
from app.services.ai_engine.telemetry.repository import AITelemetryRepository
from app.services.ai_engine.telemetry.events import AIMetricName
from app.services.ai_engine.telemetry.schemas import HealthSummaryResponse

class SystemHealthService:
    def __init__(self, db: Session):
        self.db = db
        self.repository = AITelemetryRepository(db)

    def get_health_summary(
        self,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> HealthSummaryResponse:
        """
        Gathers error and telemetry statistics to calculate system health status and uptime.
        """
        if start_date is None:
            # Default to trailing 24 hours
            start_date = datetime.utcnow() - timedelta(days=1)

        err_cnt = int(self.repository.get_sum_value(AIMetricName.COUNT_ERROR.value, start_date, end_date))
        warn_cnt = int(self.repository.get_sum_value(AIMetricName.COUNT_WARNING.value, start_date, end_date))
        val_fail_cnt = int(self.repository.get_sum_value(AIMetricName.COUNT_VALIDATION_FAILURE.value, start_date, end_date))
        tx_fail_cnt = int(self.repository.get_sum_value(AIMetricName.COUNT_TRANSACTION_FAILURE.value, start_date, end_date))
        prov_fail_cnt = int(self.repository.get_sum_value(AIMetricName.COUNT_PROVIDER_FAILURE.value, start_date, end_date))

        # 1. Compute Overall Status
        if err_cnt > 15 or prov_fail_cnt > 5 or tx_fail_cnt > 10:
            status = "unhealthy"
        elif err_cnt > 5 or val_fail_cnt > 10 or warn_cnt > 20:
            status = "degraded"
        else:
            status = "healthy"

        # 2. Compute Uptime percentage
        # Aggregate total analyses and generations as a proxy for runs
        analyses_runs = self.repository.get_sum_value(AIMetricName.COUNT_ANALYSIS.value, start_date, end_date)
        plans_runs = self.repository.get_sum_value(AIMetricName.COUNT_PLANS.value, start_date, end_date)
        total_runs = analyses_runs + plans_runs

        if total_runs > 0:
            uptime = ((total_runs - prov_fail_cnt) / total_runs) * 100.0
        else:
            uptime = 100.0

        return HealthSummaryResponse(
            status=status,
            error_count=err_cnt,
            warning_count=warn_cnt,
            validation_failures=val_fail_cnt,
            transaction_failures=tx_fail_cnt,
            ai_provider_failures=prov_fail_cnt,
            uptime_percentage=round(uptime, 2)
        )
