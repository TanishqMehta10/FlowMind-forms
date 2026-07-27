from abc import ABC, abstractmethod
from typing import List, Dict, Any
from app.models.ai_telemetry import AITelemetryMetric

class AIAuditExporter(ABC):
    @abstractmethod
    def export(self, metrics: List[AITelemetryMetric]) -> Any:
        pass

class PrometheusExporter(AIAuditExporter):
    def export(self, metrics: List[AITelemetryMetric]) -> str:
        """
        Formats metrics into the standard Prometheus exposition format.
        Example:
        # HELP ai_latency_analysis Duration of form analysis
        # TYPE ai_latency_analysis gauge
        ai_latency_analysis{form_id="123"} 350.5
        """
        lines = []
        metric_groups = {}
        for m in metrics:
            metric_groups.setdefault(m.metric_name, []).append(m)

        for name, m_list in metric_groups.items():
            lines.append(f"# HELP {name} AI platform telemetry metric for {name}")
            lines.append(f"# TYPE {name} gauge")
            for m in m_list:
                labels = []
                if m.form_id is not None:
                    labels.append(f'form_id="{m.form_id}"')
                if m.metadata_json:
                    for k, v in m.metadata_json.items():
                        if isinstance(v, (str, int, float, bool)):
                            labels.append(f'{k}="{v}"')
                
                label_str = f"{{{','.join(labels)}}}" if labels else ""
                lines.append(f"{name}{label_str} {m.metric_value}")
        return "\n".join(lines)

class OpenTelemetryExporter(AIAuditExporter):
    def export(self, metrics: List[AITelemetryMetric]) -> List[Dict[str, Any]]:
        """
        Formats metrics into standard OTLP-like dictionary records.
        """
        records = []
        for m in metrics:
            records.append({
                "name": m.metric_name,
                "value": m.metric_value,
                "timestamp": m.timestamp.isoformat() if m.timestamp else None,
                "attributes": {
                    "form_id": m.form_id,
                    **(m.metadata_json or {})
                }
            })
        return records

class GrafanaExporter(AIAuditExporter):
    def export(self, metrics: List[AITelemetryMetric]) -> Dict[str, Any]:
        """
        Formats metrics into Grafana SimpleJson/DataSource-compatible responses.
        """
        series = {}
        for m in metrics:
            series.setdefault(m.metric_name, []).append([
                m.metric_value,
                int(m.timestamp.timestamp() * 1000) if m.timestamp else 0
            ])
            
        return [
            {
                "target": name,
                "datapoints": dps
            } for name, dps in series.items()
        ]
