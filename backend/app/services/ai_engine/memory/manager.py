import logging
from sqlalchemy.orm import Session
from typing import Optional, List, Dict, Any

from app.services.ai_engine.schemas.base import FusedRecommendation
from app.services.ai_engine.memory.repository import AIMemoryRepository
from app.services.ai_engine.memory.preferences import PreferenceManager
from app.services.ai_engine.memory.scorer import MemoryScorer
from app.services.ai_engine.memory.context import MemoryContextBuilder
from app.services.ai_engine.memory.schemas import RecommendationHistoryCreate

logger = logging.getLogger("AI_MEMORY")

class AIMemoryManager:
    def __init__(self, db: Optional[Session]):
        self.db = db
        if db is not None:
            self.repository = AIMemoryRepository(db)
            self.preferences = PreferenceManager(db)
            self.scorer = MemoryScorer(db)
            self.context_builder = MemoryContextBuilder(db)
        else:
            self.repository = None
            self.preferences = None
            self.scorer = None
            self.context_builder = None

    def record_recommendation_decision(
        self,
        recommendation_id: str,
        form_id: int,
        user_id: Optional[int],
        category: str,
        action_type: str,
        decision: str,
        details: Optional[Dict[str, Any]] = None
    ):
        """Records a user acceptance or rejection of a recommendation safely. Never throws exceptions."""
        if not self.repository:
            return
        try:
            self.repository.record_decision(RecommendationHistoryCreate(
                recommendation_id=recommendation_id,
                form_id=form_id,
                user_id=user_id,
                category=category,
                action_type=action_type,
                decision=decision,
                details_json=details
            ))
        except Exception as e:
            logger.warning(f"MEMORY-FAILURE: Failed to record user decision: {str(e)}")

    def build_context(self, user_id: Optional[int] = None, org_id: int = 1) -> Dict[str, Any]:
        """Builds a lightweight memory context safely. Returns empty defaults on failure."""
        if not self.context_builder:
            return {}
        try:
            return self.context_builder.build_memory_context(user_id, org_id)
        except Exception as e:
            logger.warning(f"MEMORY-FAILURE: Failed to build memory context: {str(e)}")
            return {}

    def rank_recommendations(
        self,
        recommendations: List[FusedRecommendation],
        user_id: Optional[int] = None,
        org_id: int = 1
    ) -> List[FusedRecommendation]:
        """Adjusts priority ranking of recommendations safely. Returns unmodified list on failure."""
        if not self.scorer or not recommendations:
            return recommendations
        try:
            return self.scorer.adjust_rankings(recommendations, user_id, org_id)
        except Exception as e:
            logger.warning(f"MEMORY-FAILURE: Failed to rank recommendations: {str(e)}")
            return recommendations
