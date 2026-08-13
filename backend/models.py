from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class FormFieldModel(BaseModel):
    id: Optional[str] = None
    type: str
    label: str
    placeholder: Optional[str] = ""
    description: Optional[str] = ""
    required: bool = False
    options: Optional[List[str]] = None
    width: str = "full"

class FieldReorderRequest(BaseModel):
    field_ids: List[str]

class FieldOptionModel(BaseModel):
    id: Optional[str] = None
    field_id: str
    label: str
    value: str
    order: Optional[int] = 0

class FieldOptionReorderRequest(BaseModel):
    option_ids: List[str]

class ConditionalRuleModel(BaseModel):
    id: Optional[str] = None
    field_id: str
    operator: str = "equals" # equals, not_equals, contains, greater_than, less_than
    value: Any
    action: str = "show" # show, hide, disable, require
    target_field_id: str

class GenerateFormRequest(BaseModel):
    prompt: str = Field(..., example="mala ek student registration form banvaichai")
    target_language: Optional[str] = Field(None, example="mar_Deva")

class FormResponse(BaseModel):
    title: str
    description: str
    category: str = "General"
    emoji: str = "📝"
    color: str = "royal"
    fields: List[FormFieldModel]

class AutocorrectFormRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    fields: List[FormFieldModel]

class CopilotSuggestionModel(BaseModel):
    id: str
    category: str
    severity: str
    title: str
    description: str
    fix: str
    fieldId: Optional[str] = None

class AutocorrectResponse(BaseModel):
    title: str
    description: str
    suggestions: List[CopilotSuggestionModel]
    updated_fields: List[FormFieldModel]

class QRCodeRequest(BaseModel):
    url: str = Field(..., example="http://localhost:5173/#/f/f1")
    title: Optional[str] = None

# Workflow Models
class WorkflowNodeModel(BaseModel):
    id: str
    type: str
    label: str
    category: Optional[str] = "logic"
    config: Optional[Dict[str, Any]] = Field(default_factory=dict)
    position: Optional[Dict[str, float]] = Field(default_factory=dict)

class NodeReorderRequest(BaseModel):
    node_ids: List[str]

class WorkflowEdgeModel(BaseModel):
    id: str
    source: str
    target: str
    label: Optional[str] = None

class ExecuteWorkflowRequest(BaseModel):
    form_id: str
    form_title: Optional[str] = "Form Workflow"
    nodes: List[WorkflowNodeModel]
    edges: List[WorkflowEdgeModel]
    submission_data: Optional[Dict[str, Any]] = Field(default_factory=dict)

class WorkflowExecutionLog(BaseModel):
    node_id: str
    node_label: str
    node_type: str
    status: str  # success, skipped, failed
    timestamp: str
    details: str

class ExecuteWorkflowResponse(BaseModel):
    form_id: str
    executed_nodes: List[str]
    logs: List[WorkflowExecutionLog]
    status: str  # completed, failed
    completed_at: str

class ValidateWorkflowRequest(BaseModel):
    nodes: List[WorkflowNodeModel]
    edges: List[WorkflowEdgeModel]

class ValidateWorkflowResponse(BaseModel):
    valid: bool
    errors: List[str]
    warnings: List[str]

class GenerateWorkflowRequest(BaseModel):
    form_title: str
    form_description: Optional[str] = ""
    fields: Optional[List[Dict[str, Any]]] = Field(default_factory=list)

class GenerateWorkflowResponse(BaseModel):
    nodes: List[WorkflowNodeModel]
    edges: List[WorkflowEdgeModel]

# Auth Models
class SignUpRequest(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = ""

class SignInRequest(BaseModel):
    email: str
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class ForgotPasswordRequest(BaseModel):
    email: str

class VerifyOTPRequest(BaseModel):
    email: str
    otp: str

class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: Dict[str, Any]

class UserProfilePatch(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None

class UserModel(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = ""
    avatar_url: Optional[str] = ""
    role: Optional[str] = "user"
    status: Optional[str] = "active"
    created_at: Optional[str] = None

class UserCreateRequest(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = ""
    role: Optional[str] = "user"

class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    avatar_url: Optional[str] = None

class UserStatusPatch(BaseModel):
    status: str # active, disabled

# Forms & Versions
class FormModel(BaseModel):
    id: Optional[str] = None
    user_id: Optional[str] = None
    title: str
    description: Optional[str] = ""
    status: Optional[str] = "draft"
    emoji: Optional[str] = "📝"
    color: Optional[str] = "royal"
    category: Optional[str] = "General"
    share_slug: Optional[str] = None
    password_protect: Optional[bool] = False
    expiration: Optional[bool] = False
    require_login: Optional[bool] = False
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    submissions: Optional[int] = 0

class FormPatchModel(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    emoji: Optional[str] = None
    color: Optional[str] = None
    category: Optional[str] = None
    share_slug: Optional[str] = None
    password_protect: Optional[bool] = None
    expiration: Optional[bool] = None
    require_login: Optional[bool] = None

class FormVersionModel(BaseModel):
    id: Optional[str] = None
    form_id: str
    version_number: int
    title: str
    description: Optional[str] = ""
    fields: List[FormFieldModel] = []
    status: Optional[str] = "draft" # draft, published
    created_at: Optional[str] = None

# Publish & Public Forms
class PublishModel(BaseModel):
    form_id: str
    share_slug: str
    is_published: bool = True
    public_url: str
    qr_code_url: Optional[str] = None
    password_protected: bool = False
    published_at: Optional[str] = None

# Submissions
class SubmissionModel(BaseModel):
    id: Optional[str] = None
    form_id: str
    respondent: Optional[str] = "Anonymous"
    email: Optional[str] = "respondent@example.com"
    status: Optional[str] = "pending"
    priority: Optional[str] = "medium"
    data: Dict[str, Any]
    created_at: Optional[str] = None

class SubmissionStatusPatch(BaseModel):
    status: str

# Tasks, Notifications, Audit Logs, Settings
class TaskModel(BaseModel):
    id: Optional[str] = None
    user_id: Optional[str] = None
    title: str
    type: Optional[str] = "review"
    form: Optional[str] = "Form"
    assignee: Optional[str] = "You"
    due: Optional[str] = "Today"
    priority: Optional[str] = "medium"
    status: Optional[str] = "todo"
    created_at: Optional[str] = None

class TaskPatchModel(BaseModel):
    title: Optional[str] = None
    type: Optional[str] = None
    form: Optional[str] = None
    assignee: Optional[str] = None
    due: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None

class NotificationModel(BaseModel):
    id: str
    title: str
    message: str
    read: bool = False
    type: str = "info"
    created_at: str

class AuditLogModel(BaseModel):
    id: str
    action: str
    resource: str
    user: str
    timestamp: str
    ip_address: Optional[str] = "127.0.0.1"

class SettingsModel(BaseModel):
    workspace_name: str = "FlowMind Pro Workspace"
    default_language: str = "en"
    ai_copilot_enabled: bool = True
    security_armed: bool = True

class AnalyticsResponse(BaseModel):
    metric: str
    period: str
    data: List[Dict[str, Any]]

# Roles, Permissions & Workspace
class RoleModel(BaseModel):
    id: str
    name: str
    description: str
    permissions_count: int

class PermissionModel(BaseModel):
    role_id: str
    permissions: List[str]

class WorkspaceModel(BaseModel):
    id: str
    name: str
    members_count: int
    plan: str = "Pro"

class WorkspaceInviteRequest(BaseModel):
    email: str
    role: str = "member"

# Workflow DB
class WorkflowDBModel(BaseModel):
    id: Optional[str] = None
    user_id: Optional[str] = None
    name: Optional[str] = "Untitled Workflow"
    form_id: Optional[str] = None
    nodes: List[Dict[str, Any]] = []
    edges: List[Dict[str, Any]] = []

# Multilingual & IndicTrans2 Translation Models
class TranslateTextRequest(BaseModel):
    text: str = Field(..., example="Customer Feedback Form")
    target_language: str = Field(..., example="hin_Deva")
    source_language: Optional[str] = Field("eng_Latn", example="eng_Latn")

class TranslateTextResponse(BaseModel):
    original_text: str
    translated_text: str
    source_language: str
    target_language: str

class TranslateFormSchemaRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    fields: List[FormFieldModel]
    target_language: str = Field(..., example="hin_Deva")
    source_language: Optional[str] = "eng_Latn"

class TranslateFormSchemaResponse(BaseModel):
    title: str
    description: str
    fields: List[FormFieldModel]
    target_language: str
