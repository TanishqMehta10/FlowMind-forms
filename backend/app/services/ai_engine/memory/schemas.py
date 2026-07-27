from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional, Dict, Any, List

class RecommendationHistoryCreate(BaseModel):
    recommendation_id: str
    form_id: int
    user_id: Optional[int] = None
    category: str
    action_type: str
    decision: str = "pending"
    details_json: Optional[Dict[str, Any]] = None

class RecommendationHistoryResponse(BaseModel):
    id: int
    timestamp: datetime
    recommendation_id: str
    form_id: int
    user_id: Optional[int]
    category: str
    action_type: str
    decision: str
    details_json: Optional[Dict[str, Any]]

    model_config = ConfigDict(from_attributes=True)

class OrgPreferenceCreate(BaseModel):
    preference_key: str
    preference_value: str
    org_id: Optional[int] = 1

class OrgPreferenceResponse(BaseModel):
    id: int
    org_id: Optional[int]
    preference_key: str
    preference_value: str
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class UserPreferenceCreate(BaseModel):
    preference_key: str
    preference_value: str

class UserPreferenceResponse(BaseModel):
    id: int
    user_id: int
    preference_key: str
    preference_value: str
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class LearningStatisticsResponse(BaseModel):
    total_recommendations_served: int
    accepted_count: int
    rejected_count: int
    ignored_count: int
    acceptance_rate: float
    top_accepted_categories: List[str]
    top_rejected_categories: List[str]
