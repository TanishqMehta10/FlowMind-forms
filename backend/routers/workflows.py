from fastapi import APIRouter, HTTPException, Query, Header
from typing import List, Optional, Dict, Any
import uuid
try:
    from backend.models import (
        WorkflowDBModel, WorkflowNodeModel, WorkflowEdgeModel, NodeReorderRequest,
        ExecuteWorkflowRequest, ExecuteWorkflowResponse, ValidateWorkflowRequest,
        ValidateWorkflowResponse, GenerateWorkflowRequest, GenerateWorkflowResponse
    )
    from backend.workflow_engine import execute_workflow, validate_workflow, generate_workflow_with_ai
    from backend.database import db_get_workflow, db_get_workflows, db_save_workflow, get_authenticated_user_id, workflows_store
except ImportError:
    from models import (
        WorkflowDBModel, WorkflowNodeModel, WorkflowEdgeModel, NodeReorderRequest,
        ExecuteWorkflowRequest, ExecuteWorkflowResponse, ValidateWorkflowRequest,
        ValidateWorkflowResponse, GenerateWorkflowRequest, GenerateWorkflowResponse
    )
    from workflow_engine import execute_workflow, validate_workflow, generate_workflow_with_ai
    from database import db_get_workflow, db_get_workflows, db_save_workflow, get_authenticated_user_id, workflows_store

router = APIRouter(tags=["Workflow Engine"])

# ============ Workflow Core Routes ============
@router.get("/workflows", response_model=List[WorkflowDBModel])
def list_workflows(form_id: Optional[str] = None, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    if form_id:
        wf = db_get_workflow(form_id=form_id, user_id=uid)
        return [wf] if wf else []
    return db_get_workflows(user_id=uid)

@router.get("/workflows/{workflow_id}", response_model=WorkflowDBModel)
def get_workflow_by_id(workflow_id: str, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    wf = workflows_store.get(workflow_id) or db_get_workflow(form_id=workflow_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if uid and wf.get("user_id") and wf.get("user_id") != uid:
        raise HTTPException(status_code=403, detail="Access forbidden: Not your workflow")
    return wf

@router.post("/workflows", response_model=WorkflowDBModel)
def create_workflow(wf: WorkflowDBModel, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    data = wf.dict()
    if not data.get("id"):
        data["id"] = f"wf_{uuid.uuid4().hex[:8]}"
    if uid:
        data["user_id"] = uid
    saved = db_save_workflow(data)
    return saved or data

@router.put("/workflows/{workflow_id}", response_model=WorkflowDBModel)
def update_workflow(workflow_id: str, wf: WorkflowDBModel, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    existing = workflows_store.get(workflow_id) or db_get_workflow(form_id=workflow_id)
    if existing and uid and existing.get("user_id") and existing.get("user_id") != uid:
        raise HTTPException(status_code=403, detail="Access forbidden: Cannot update another user's workflow")
    data = wf.dict()
    data["id"] = workflow_id
    if uid:
        data["user_id"] = uid
    saved = db_save_workflow(data)
    return saved or data

@router.delete("/workflows/{workflow_id}")
def delete_workflow(workflow_id: str, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    existing = workflows_store.get(workflow_id) or db_get_workflow(form_id=workflow_id)
    if existing and uid and existing.get("user_id") and existing.get("user_id") != uid:
        raise HTTPException(status_code=403, detail="Access forbidden: Cannot delete another user's workflow")
    return {"message": f"Workflow {workflow_id} deleted successfully"}

# ============ Workflow Nodes Routes ============
@router.get("/workflow-nodes/{workflow_id}", response_model=List[WorkflowNodeModel])
def get_workflow_nodes(workflow_id: str):
    wf = db_get_workflow()
    if wf and "nodes" in wf:
        return wf["nodes"]
    return [
        {"id": "n1", "type": "trigger-submission", "label": "Submission Trigger", "category": "trigger"},
        {"id": "n2", "type": "action-email", "label": "Email Dispatcher", "category": "action"}
    ]

@router.post("/workflow-nodes", response_model=WorkflowNodeModel)
def add_workflow_node(node: WorkflowNodeModel):
    if not node.id:
        node.id = f"n_{uuid.uuid4().hex[:6]}"
    return node

@router.put("/workflow-nodes/{node_id}", response_model=WorkflowNodeModel)
def update_workflow_node(node_id: str, node: WorkflowNodeModel):
    return {**node.dict(), "id": node_id}

@router.delete("/workflow-nodes/{node_id}")
def delete_workflow_node(node_id: str):
    return {"message": f"Node {node_id} deleted"}

@router.patch("/workflow-nodes/reorder")
def reorder_workflow_nodes(req: NodeReorderRequest):
    return {"message": "Nodes reordered", "ordered_ids": req.node_ids}

# ============ Workflow Connections Routes ============
@router.get("/workflow-connections/{workflow_id}", response_model=List[WorkflowEdgeModel])
def get_workflow_connections(workflow_id: str):
    return [
        {"id": "e1-2", "source": "n1", "target": "n2", "label": "Pass"}
    ]

@router.post("/workflow-connections", response_model=WorkflowEdgeModel)
def add_workflow_connection(edge: WorkflowEdgeModel):
    if not edge.id:
        edge.id = f"e_{edge.source}_{edge.target}"
    return edge

@router.delete("/workflow-connections/{connection_id}")
def delete_workflow_connection(connection_id: str):
    return {"message": f"Connection {connection_id} deleted"}

# ============ Python DAG Execution Engine Endpoints ============
@router.post("/api/workflow/execute", response_model=ExecuteWorkflowResponse)
@router.post("/api/workflows/execute", response_model=ExecuteWorkflowResponse)
def execute_workflow_endpoint(req: ExecuteWorkflowRequest):
    return execute_workflow(req)

@router.post("/api/workflow/validate", response_model=ValidateWorkflowResponse)
@router.post("/api/workflows/validate", response_model=ValidateWorkflowResponse)
def validate_workflow_endpoint(req: ValidateWorkflowRequest):
    return validate_workflow(req)

@router.post("/api/workflow/generate", response_model=GenerateWorkflowResponse)
@router.post("/api/workflows/generate-ai", response_model=GenerateWorkflowResponse)
def generate_workflow_ai_endpoint(req: GenerateWorkflowRequest):
    return generate_workflow_with_ai(req)

