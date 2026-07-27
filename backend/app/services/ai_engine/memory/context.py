from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
from app.services.ai_engine.memory.preferences import PreferenceManager
from app.services.ai_engine.memory.repository import AIMemoryRepository

class MemoryContextBuilder:
    def __init__(self, db: Session):
        self.db = db
        self.pref_manager = PreferenceManager(db)
        self.repository = AIMemoryRepository(db)

    def build_memory_context(self, user_id: Optional[int] = None, org_id: int = 1) -> Dict[str, Any]:
        """
        Compiles a lightweight context summary of organization preferences and historical patterns.
        """
        org_prefs = self.pref_manager.get_resolved_org_preferences(org_id)
        stats = self.repository.get_learning_statistics()

        return {
            "org_preferences": org_prefs,
            "top_accepted_categories": stats.top_accepted_categories,
            "top_rejected_categories": stats.top_rejected_categories,
            "acceptance_rate": stats.acceptance_rate,
            "has_historical_data": stats.total_recommendations_served > 0
        }
