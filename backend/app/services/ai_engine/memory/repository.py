from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List, Dict, Any
from app.models.ai_memory import AIMemoryRecommendationHistory, AIMemoryOrgPreference, AIMemoryUserPreference
from app.services.ai_engine.memory.schemas import (
    RecommendationHistoryCreate, OrgPreferenceCreate, UserPreferenceCreate, LearningStatisticsResponse
)

class AIMemoryRepository:
    def __init__(self, db: Session):
        self.db = db

    # --- Recommendation History ---
    def record_decision(self, data: RecommendationHistoryCreate) -> AIMemoryRecommendationHistory:
        """Records or updates a user decision on a generated recommendation."""
        # Check if already recorded to avoid duplicates
        existing = self.db.query(AIMemoryRecommendationHistory).filter(
            AIMemoryRecommendationHistory.recommendation_id == data.recommendation_id,
            AIMemoryRecommendationHistory.form_id == data.form_id
        ).first()

        if existing:
            existing.decision = data.decision
            if data.user_id:
                existing.user_id = data.user_id
            if data.details_json:
                existing.details_json = data.details_json
            self.db.flush()
            return existing

        db_history = AIMemoryRecommendationHistory(
            recommendation_id=data.recommendation_id,
            form_id=data.form_id,
            user_id=data.user_id,
            category=data.category,
            action_type=data.action_type,
            decision=data.decision,
            details_json=data.details_json
        )
        self.db.add(db_history)
        self.db.flush()
        return db_history

    def get_recommendation_history(
        self,
        form_id: Optional[int] = None,
        user_id: Optional[int] = None,
        category: Optional[str] = None,
        decision: Optional[str] = None,
        limit: int = 1000
    ) -> List[AIMemoryRecommendationHistory]:
        """Retrieves user decision history matching the filters."""
        query = self.db.query(AIMemoryRecommendationHistory)
        if form_id is not None:
            query = query.filter(AIMemoryRecommendationHistory.form_id == form_id)
        if user_id is not None:
            query = query.filter(AIMemoryRecommendationHistory.user_id == user_id)
        if category is not None:
            query = query.filter(AIMemoryRecommendationHistory.category == category)
        if decision is not None:
            query = query.filter(AIMemoryRecommendationHistory.decision == decision)
        return query.order_by(AIMemoryRecommendationHistory.timestamp.desc()).limit(limit).all()

    # --- Organization Preferences ---
    def set_org_preference(self, data: OrgPreferenceCreate) -> AIMemoryOrgPreference:
        """Sets or updates an organization preference."""
        pref = self.db.query(AIMemoryOrgPreference).filter(
            AIMemoryOrgPreference.preference_key == data.preference_key,
            AIMemoryOrgPreference.org_id == data.org_id
        ).first()

        if pref:
            pref.preference_value = data.preference_value
            self.db.flush()
            return pref

        pref = AIMemoryOrgPreference(
            org_id=data.org_id,
            preference_key=data.preference_key,
            preference_value=data.preference_value
        )
        self.db.add(pref)
        self.db.flush()
        return pref

    def get_org_preferences(self, org_id: int = 1) -> List[AIMemoryOrgPreference]:
        """Retrieves all preferences for an organization."""
        return self.db.query(AIMemoryOrgPreference).filter(AIMemoryOrgPreference.org_id == org_id).all()

    def reset_org_preferences(self, org_id: int = 1):
        """Clears all organization preferences (Admin only)."""
        self.db.query(AIMemoryOrgPreference).filter(AIMemoryOrgPreference.org_id == org_id).delete()
        self.db.flush()

    # --- User Preferences ---
    def set_user_preference(self, user_id: int, key: str, value: str) -> AIMemoryUserPreference:
        """Sets or updates user preference."""
        pref = self.db.query(AIMemoryUserPreference).filter(
            AIMemoryUserPreference.user_id == user_id,
            AIMemoryUserPreference.preference_key == key
        ).first()

        if pref:
            pref.preference_value = value
            self.db.flush()
            return pref

        pref = AIMemoryUserPreference(
            user_id=user_id,
            preference_key=key,
            preference_value=value
        )
        self.db.add(pref)
        self.db.flush()
        return pref

    def get_user_preferences(self, user_id: int) -> List[AIMemoryUserPreference]:
        """Retrieves all lightweight preferences for a user."""
        return self.db.query(AIMemoryUserPreference).filter(AIMemoryUserPreference.user_id == user_id).all()

    def reset_user_preferences(self, user_id: int):
        """Clears all user-specific preferences."""
        self.db.query(AIMemoryUserPreference).filter(AIMemoryUserPreference.user_id == user_id).delete()
        self.db.flush()

    # --- Statistics Aggregations ---
    def get_learning_statistics(self) -> LearningStatisticsResponse:
        """Aggregates historical user decisions to compile platform learning statistics."""
        total = self.db.query(AIMemoryRecommendationHistory).count()
        accepted = self.db.query(AIMemoryRecommendationHistory).filter(AIMemoryRecommendationHistory.decision == "accepted").count()
        rejected = self.db.query(AIMemoryRecommendationHistory).filter(AIMemoryRecommendationHistory.decision == "rejected").count()
        ignored = self.db.query(AIMemoryRecommendationHistory).filter(AIMemoryRecommendationHistory.decision == "ignored").count()

        rate = (accepted / total * 100.0) if total > 0 else 100.0

        # Top accepted categories
        top_acc = self.db.query(
            AIMemoryRecommendationHistory.category,
            func.count(AIMemoryRecommendationHistory.id)
        ).filter(
            AIMemoryRecommendationHistory.decision == "accepted"
        ).group_by(
            AIMemoryRecommendationHistory.category
        ).order_by(
            func.count(AIMemoryRecommendationHistory.id).desc()
        ).limit(3).all()

        # Top rejected categories
        top_rej = self.db.query(
            AIMemoryRecommendationHistory.category,
            func.count(AIMemoryRecommendationHistory.id)
        ).filter(
            AIMemoryRecommendationHistory.decision == "rejected"
        ).group_by(
            AIMemoryRecommendationHistory.category
        ).order_by(
            func.count(AIMemoryRecommendationHistory.id).desc()
        ).limit(3).all()

        return LearningStatisticsResponse(
            total_recommendations_served=total,
            accepted_count=accepted,
            rejected_count=rejected,
            ignored_count=ignored,
            acceptance_rate=round(rate, 2),
            top_accepted_categories=[x[0] for x in top_acc],
            top_rejected_categories=[x[0] for x in top_rej]
        )
