from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.services.ai_engine.schemas.base import FusedRecommendation
from app.services.ai_engine.memory.repository import AIMemoryRepository
from app.services.ai_engine.memory.preferences import PreferenceManager

class MemoryScorer:
    def __init__(self, db: Session):
        self.db = db
        self.repository = AIMemoryRepository(db)
        self.pref_manager = PreferenceManager(db)

    def adjust_rankings(
        self,
        recommendations: List[FusedRecommendation],
        user_id: Optional[int] = None,
        org_id: int = 1
    ) -> List[FusedRecommendation]:
        """
        Adjusts the priority scores and sorting order of recommendations using
        historical acceptance/rejection patterns and organization preferences.
        """
        # 1. Fetch preferences and history context
        org_prefs = self.pref_manager.get_resolved_org_preferences(org_id)
        user_prefs = self.pref_manager.get_resolved_user_preferences(user_id) if user_id else {}
        history = self.repository.get_recommendation_history(user_id=user_id)

        # Build category acceptance stats
        cat_accepted = {}
        cat_rejected = {}
        for h in history:
            if h.decision == "accepted":
                cat_accepted[h.category] = cat_accepted.get(h.category, 0) + 1
            elif h.decision == "rejected":
                cat_rejected[h.category] = cat_rejected.get(h.category, 0) + 1

        # Priority level mappings
        priority_map = {
            "CRITICAL": 4.0,
            "HIGH": 3.0,
            "MEDIUM": 2.0,
            "LOW": 1.0
        }
        reverse_priority_map = [
            (3.5, "CRITICAL"),
            (2.5, "HIGH"),
            (1.5, "MEDIUM"),
            (0.0, "LOW")
        ]

        scored_recs = []
        for rec in recommendations:
            # Start with base score from current priority
            base_score = priority_map.get(rec.priority, 2.0)

            # A. Acceptance Frequency Adjustment
            acc_count = cat_accepted.get(rec.category, 0)
            rej_count = cat_rejected.get(rec.category, 0)
            total_decisions = acc_count + rej_count

            if total_decisions >= 3:
                acceptance_rate = acc_count / total_decisions
                if acceptance_rate >= 0.7:
                    base_score += 0.5  # High acceptance boost
                elif acceptance_rate <= 0.3:
                    base_score -= 0.5  # High rejection demotion

            # B. Org Preference Match (e.g. naming_convention, layout_style)
            naming_pref = org_prefs.get("naming_convention", "snake_case")
            if naming_pref == "snake_case" and "_" in rec.suggested_fix.lower():
                base_score += 0.2
            elif naming_pref == "camelCase" and any(c.isupper() for c in rec.suggested_fix if c.isalpha()):
                base_score += 0.2

            # C. User preference match (e.g. user dismissed category)
            # If user has rejected a specific category more than 3 times, demote
            if user_id and rej_count > 3:
                base_score -= 0.8

            # Bound score between 1.0 and 4.0
            base_score = max(1.0, min(4.0, base_score))

            # D. Re-map score back to priority string
            new_priority = "LOW"
            for threshold, label in reverse_priority_map:
                if base_score >= threshold:
                    new_priority = label
                    break

            rec.priority = new_priority
            # We sort primarily by base_score descending
            scored_recs.append((base_score, rec))

        # Sort recommendations by final priority score descending
        scored_recs.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored_recs]
