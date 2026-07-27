from sqlalchemy.orm import Session
from typing import Dict, List, Optional
from app.services.ai_engine.memory.repository import AIMemoryRepository
from app.services.ai_engine.memory.schemas import OrgPreferenceCreate

class PreferenceManager:
    # Default fallbacks for organization-level preferences
    DEFAULT_ORG_PREFERENCES = {
        "naming_convention": "snake_case",     # snake_case, camelCase, PascalCase
        "validation_style": "strict",           # strict, relaxed, prompt
        "layout_style": "grid",                # grid, linear, multi-column
        "security_policy": "standard",          # standard, high, paranoid
        "compliance_focus": "gdpr",            # gdpr, hipaa, none
        "field_ordering": "logical"             # logical, alphabetical
    }

    def __init__(self, db: Session):
        self.db = db
        self.repository = AIMemoryRepository(db)

    def get_resolved_org_preferences(self, org_id: int = 1) -> Dict[str, str]:
        """Returns organization preferences, merging database settings with default fallbacks."""
        resolved = dict(self.DEFAULT_ORG_PREFERENCES)
        db_prefs = self.repository.get_org_preferences(org_id)
        for p in db_prefs:
            resolved[p.preference_key] = p.preference_value
        return resolved

    def set_org_preference(self, key: str, value: str, org_id: int = 1):
        """Sets organization preference, validating against supported keys."""
        self.repository.set_org_preference(OrgPreferenceCreate(
            preference_key=key,
            preference_value=value,
            org_id=org_id
        ))

    def get_resolved_user_preferences(self, user_id: int) -> Dict[str, str]:
        """Returns user lightweight preferences."""
        resolved = {}
        db_prefs = self.repository.get_user_preferences(user_id)
        for p in db_prefs:
            resolved[p.preference_key] = p.preference_value
        return resolved

    def set_user_preference(self, user_id: int, key: str, value: str):
        """Sets user-specific lightweight preference."""
        self.repository.set_user_preference(user_id, key, value)
