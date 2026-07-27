import hashlib
from app.services.ai_engine.rules import RuleResult
from app.services.ai_engine.schemas.base import (
    SemanticIntelligenceReport,
    FusedRecommendation,
    ReadinessScores,
    FusedIntelligenceReport
)

class RecommendationFusionEngine:
    """
    Recommendation Fusion Layer that consolidates static rule engine findings
    and LLM semantic insights into a single unified report.
    Resolves overlaps, deduplicates conflicts, computes readiness scores,
    and determines dynamic priority weights.
    """
    def __init__(self):
        # Normalize category names
        self.category_mapping = {
            "field": "Business",
            "business": "Business",
            "validation": "Business",
            "ux": "UX",
            "accessibility": "Accessibility",
            "security": "Security",
            "compliance": "Compliance",
            "workflow": "Workflow",
            "automation": "Automation"
        }

    def _generate_id(self, key_parts: list[str]) -> str:
        """Generates a stable, unique 12-character hex hash based on key parts."""
        raw_key = ":".join(key_parts).lower()
        return hashlib.sha256(raw_key.encode()).hexdigest()[:12]

    def _map_category(self, cat: str) -> str:
        """Normalizes categories to the standard defined groups."""
        normalized = cat.strip().lower()
        return self.category_mapping.get(normalized, "Business")

    def fuse(
        self,
        rule_violations: list[RuleResult],
        semantic_report: SemanticIntelligenceReport,
        db = None,
        user_id = None
    ) -> FusedIntelligenceReport:
        """
        Merges deterministic rule violations and LLM semantic analyses into a single report.
        """
        fused_recs: dict[str, FusedRecommendation] = {}

        # 1. Process Rule Engine Violations
        for v in rule_violations:
            cat = self._map_category(v.category)
            stable_id = self._generate_id(["rule", v.rule_id, v.problem])
            
            # Determine dynamic priority base score
            priority_score = 1.0 if v.severity == "CRITICAL" else 0.8 if v.severity == "HIGH" else 0.5 if v.severity == "MEDIUM" else 0.2
            
            # Metadata computations
            difficulty = "EASY"
            if cat in {"Workflow", "Compliance"}:
                difficulty = "MEDIUM"
                
            risk_level = v.severity
            human_approval = v.severity in {"CRITICAL", "HIGH"} or cat in {"Security", "Compliance", "Workflow"}
            
            fused_recs[stable_id] = FusedRecommendation(
                id=stable_id,
                category=cat,
                priority=v.severity,
                problem=v.problem,
                explanation=v.explanation,
                suggested_fix=v.suggested_fix,
                auto_fixable=v.auto_fixable,
                confidence_score=v.confidence,
                source="RuleEngine",
                difficulty=difficulty,
                risk_level=risk_level,
                human_approval_required=human_approval
            )

        # 2. Process Semantic Report Missing Fields
        for mf in semantic_report.missing_information:
            stable_id = self._generate_id(["missing", mf.field_name])
            cat = "Business"
            
            # Conflict resolution: if Rule Engine already resolved duplicates or keys,
            # semantic recommendations are updated safely.
            priority = "HIGH" if mf.is_required else "MEDIUM"
            risk_level = "HIGH" if mf.is_required else "MEDIUM"
            
            fused_recs[stable_id] = FusedRecommendation(
                id=stable_id,
                category=cat,
                priority=priority,
                problem=f"Missing recommended business field: '{mf.field_name}'",
                explanation=mf.reason,
                suggested_fix=f"Add a new {mf.field_type} field titled '{mf.field_name}' (Required: {mf.is_required}).",
                auto_fixable=True,
                confidence_score=semantic_report.confidence,
                source="SemanticEngine",
                difficulty="EASY",
                risk_level=risk_level,
                human_approval_required=False
            )

        # 3. Process Semantic Workflow Recommendations
        for wr in semantic_report.workflow_recommendations:
            stable_id = self._generate_id(["workflow", wr.step_name, wr.assigned_role])
            cat = "Workflow"
            
            # Deduplicate conflicts: if Rule Engine already raised an unassigned approval step for this role, merge them!
            is_duplicate = False
            for r_id, r_rec in list(fused_recs.items()):
                if r_rec.category == "Workflow" and wr.assigned_role.lower() in r_rec.problem.lower():
                    # Merge semantic explanation and elevate details
                    r_rec.explanation += f" LLM reasoning: {wr.reason}"
                    r_rec.source = "Fused"
                    is_duplicate = True
                    break
            
            if not is_duplicate:
                fused_recs[stable_id] = FusedRecommendation(
                    id=stable_id,
                    category=cat,
                    priority="HIGH" if wr.step_type == "approval" else "MEDIUM",
                    problem=f"Recommended approval step: '{wr.step_name}'",
                    explanation=wr.reason,
                    suggested_fix=f"Add a workflow step titled '{wr.step_name}' of type {wr.step_type} assigned to {wr.assigned_role}.",
                    auto_fixable=True,
                    confidence_score=semantic_report.confidence,
                    source="SemanticEngine",
                    difficulty="MEDIUM",
                    risk_level="MEDIUM",
                    human_approval_required=True
                )

        # 4. Process Semantic Compliance Findings
        for cf in semantic_report.compliance_findings:
            stable_id = self._generate_id(["compliance", cf.standard, cf.details[:20]])
            cat = "Compliance"
            
            # Deduplicate: merge with existing privacy consent rules
            is_duplicate = False
            for r_id, r_rec in list(fused_recs.items()):
                if r_rec.category in {"Compliance", "Security"} and cf.standard.lower() in r_rec.explanation.lower():
                    r_rec.explanation += f" Verified compliance issue: {cf.details}"
                    r_rec.source = "Fused"
                    is_duplicate = True
                    break
            
            if not is_duplicate:
                fused_recs[stable_id] = FusedRecommendation(
                    id=stable_id,
                    category=cat,
                    priority=cf.risk_level,
                    problem=f"Compliance exposure ({cf.standard})",
                    explanation=cf.details,
                    suggested_fix=f"Address compliance standards for {cf.standard} by modifying field collection rules.",
                    auto_fixable=cf.standard.lower() in {"gdpr", "pii"},
                    confidence_score=semantic_report.confidence,
                    source="SemanticEngine",
                    difficulty="HARD" if cf.risk_level == "CRITICAL" else "MEDIUM",
                    risk_level=cf.risk_level,
                    human_approval_required=True
                )

        # 5. Process Semantic Automation Recommendations
        for ar in semantic_report.automation_recommendations:
            stable_id = self._generate_id(["automation", ar.automation_type, ar.target_system])
            cat = "Automation"
            
            fused_recs[stable_id] = FusedRecommendation(
                id=stable_id,
                category=cat,
                priority="LOW",
                problem=f"Integration opportunity with {ar.target_system}",
                explanation=ar.reason,
                suggested_fix=f"Configure an automated {ar.automation_type} connector to {ar.target_system}.",
                auto_fixable=True,
                confidence_score=semantic_report.confidence,
                source="SemanticEngine",
                difficulty="MEDIUM",
                risk_level="LOW",
                human_approval_required=True
            )

        # 6. Process Risk Findings
        for rf in semantic_report.risk_findings:
            stable_id = self._generate_id(["risk", rf.category, rf.description[:20]])
            cat = self._map_category(rf.category)
            
            fused_recs[stable_id] = FusedRecommendation(
                id=stable_id,
                category=cat,
                priority="HIGH" if rf.category == "security" else "MEDIUM",
                problem=f"Identified operational risk: {rf.description[:40]}",
                explanation=f"{rf.description}. Potential Impact: {rf.impact}",
                suggested_fix="Review operational variables to mitigate risk.",
                auto_fixable=False,
                confidence_score=semantic_report.confidence,
                source="SemanticEngine",
                difficulty="MEDIUM",
                risk_level="HIGH" if rf.category == "security" else "MEDIUM",
                human_approval_required=True
            )

        # 7. Compute Readiness Scores
        # Defaults to 100% readiness, deductions are subtracted based on recommendation priorities
        score_deductions = {
            "CRITICAL": 25.0,
            "HIGH": 15.0,
            "MEDIUM": 8.0,
            "LOW": 3.0
        }
        
        category_recs: dict[str, list[FusedRecommendation]] = {
            "Business": [], "Workflow": [], "Security": [], "Compliance": [], "UX": [], "Accessibility": [], "Automation": []
        }
        
        for rec in fused_recs.values():
            if rec.category in category_recs:
                category_recs[rec.category].append(rec)
                
        readiness = {}
        for cat_name, recs in category_recs.items():
            cat_score = 100.0
            for r in recs:
                cat_score -= score_deductions.get(r.priority, 5.0)
            readiness[cat_name.lower()] = max(0.0, min(100.0, cat_score))

        # Overall score is the mathematical average
        overall = sum(readiness.values()) / len(readiness)

        scores = ReadinessScores(
            business=readiness["business"],
            workflow=readiness["workflow"],
            security=readiness["security"],
            compliance=readiness["compliance"],
            ux=readiness["ux"],
            automation=readiness["automation"],
            overall=overall
        )

        recommendations_list = list(fused_recs.values())
        if db:
            try:
                from app.services.ai_engine.memory.manager import AIMemoryManager
                memory_mgr = AIMemoryManager(db)
                recommendations_list = memory_mgr.rank_recommendations(recommendations_list, user_id=user_id)
            except Exception:
                pass

        return FusedIntelligenceReport(
            business_purpose=semantic_report.business_purpose,
            business_category=semantic_report.business_category,
            typical_business_process=semantic_report.typical_business_process,
            readiness_scores=scores,
            recommendations=recommendations_list
        )
