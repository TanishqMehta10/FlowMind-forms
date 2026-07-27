import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { applyNodeChanges, applyEdgeChanges } from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import { formsService } from '../../../services/forms.service';
import { workflowsService, type WorkflowDefinitionData } from '../../../services/workflows.service';
import { useWorkflowStore } from '../../../store/useWorkflowStore';
import { WorkflowToolbox } from './WorkflowToolbox';
import { WorkflowCanvas } from './WorkflowCanvas';
import { StepPropertiesPanel } from './StepPropertiesPanel';
// WorkflowToolbar removed as it will be managed by BuilderToolbar
import { Card, CardContent } from '../../../components/ui/card';

export const WorkflowBuilderWorkspace: React.FC = () => {
  const formIdStr = useParams().id;
  const formId = Number(formIdStr);
  const queryClient = useQueryClient();

  const {
    nodes,
    edges,
    isPropertiesExpanded,
    setNodes,
    setEdges,
    setSelectedNode,
    setEditingNode,
  } = useWorkflowStore();

  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowDefinitionData | null>(null);

  // Fetch Form
  const formQuery = useQuery({
    queryKey: ['forms', formId],
    queryFn: () => formsService.getForm(formId),
    enabled: !isNaN(formId),
  });

  // Fetch Workflow definitions
  const workflowsQuery = useQuery({
    queryKey: ['workflows', 'form', formId],
    queryFn: () => workflowsService.getDefinitions(formId),
    enabled: !isNaN(formId),
  });

  // Create workflow definition mutation (Auto-initialize default workflow if empty)
  const createWorkflowMutation = useMutation({
    mutationFn: async (data: any) => {
      const newWf = await workflowsService.createDefinition(formId, data);
      return newWf;
    },
    onSuccess: (newWf) => {
      setActiveWorkflow(newWf);
      queryClient.invalidateQueries({ queryKey: ['workflows', 'form', formId] });
      queryClient.invalidateQueries({ queryKey: ['workflow-steps', newWf.id] });
    },
  });

  const creationDispatched = useRef(false);

  useEffect(() => {
    if (workflowsQuery.data) {
      if (workflowsQuery.data.length === 0) {
        if (!creationDispatched.current) {
          creationDispatched.current = true;
          createWorkflowMutation.mutate({
            name: 'Default Workflow Pipeline',
            description: 'Auto-progression approval pipeline',
          });
        }
      } else {
        setActiveWorkflow(workflowsQuery.data[0]);
      }
    }
  }, [workflowsQuery.data, formId, createWorkflowMutation]);

  // Fetch steps for active workflow
  const stepsQuery = useQuery({
    queryKey: ['workflow-steps', activeWorkflow?.id],
    queryFn: () => workflowsService.getSteps(activeWorkflow!.id),
    enabled: !!activeWorkflow,
  });

  const steps = useMemo(() => stepsQuery.data || [], [stepsQuery.data]);

  // Mappings to React Flow Nodes & Edges
  useEffect(() => {
    // Virtual Start Node
    const startNode: Node = {
      id: 'start_virtual',
      type: 'workflowNode',
      position: { x: 100, y: 50 },
      data: {
        label: 'Start Node',
        step_type: 'start',
        step_order: 0,
        assignee_type: 'none',
        is_active: true,
      },
    };

    if (steps.length > 0) {
      // Sort by step_order
      const sorted = [...steps].sort((a, b) => a.step_order - b.step_order);

      const dbNodes: Node[] = sorted.map((step, idx) => ({
        id: String(step.id),
        type: 'workflowNode',
        position: { x: 100, y: (idx + 1) * 140 + 50 },
        data: {
          label: step.step_name,
          step_type: step.step_type,
          step_order: step.step_order,
          assignee_type: step.assignee_type,
          assigned_to_role: step.assigned_to_role,
          assigned_to_user: step.assigned_to_user,
          is_active: step.is_active,
        },
      }));

      const endNode: Node = {
        id: 'end_virtual',
        type: 'workflowNode',
        position: { x: 100, y: (sorted.length + 1) * 140 + 50 },
        data: {
          label: 'End Node',
          step_type: 'end',
          step_order: 999,
          assignee_type: 'none',
          is_active: true,
        },
      };

      const flowNodes = [startNode, ...dbNodes, endNode];
      const flowEdges: Edge[] = [];

      // Edge from Start to first node
      flowEdges.push({
        id: `edge-start-${sorted[0].id}`,
        source: 'start_virtual',
        target: String(sorted[0].id),
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#94a3b8', strokeWidth: 2 },
      });

      // Internal edges
      for (let i = 0; i < sorted.length - 1; i++) {
        flowEdges.push({
          id: `edge-${sorted[i].id}-${sorted[i+1].id}`,
          source: String(sorted[i].id),
          target: String(sorted[i+1].id),
          type: 'smoothstep',
          animated: true,
          style: { stroke: '#94a3b8', strokeWidth: 2 },
        });
      }

      // Edge from last node to End
      flowEdges.push({
        id: `edge-${sorted[sorted.length - 1].id}-end`,
        source: String(sorted[sorted.length - 1].id),
        target: 'end_virtual',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#94a3b8', strokeWidth: 2 },
      });

      setNodes(flowNodes);
      setEdges(flowEdges);
    } else {
      const endNode: Node = {
        id: 'end_virtual',
        type: 'workflowNode',
        position: { x: 100, y: 190 },
        data: {
          label: 'End Node',
          step_type: 'end',
          step_order: 999,
          assignee_type: 'none',
          is_active: true,
        },
      };
      
      const defaultEdge: Edge = {
        id: 'edge-start-end',
        source: 'start_virtual',
        target: 'end_virtual',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#94a3b8', strokeWidth: 2 },
      };

      setNodes([startNode, endNode]);
      setEdges([defaultEdge]);
    }
  }, [steps, setNodes, setEdges]);

  // Changes handlers
  const onNodesChange = (changes: any) => {
    setNodes(applyNodeChanges(changes, nodes));
  };

  const onEdgesChange = (changes: any) => {
    setEdges(applyEdgeChanges(changes, edges));
  };

  const onNodeClick = (_event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
    const targetStep = steps.find((s) => String(s.id) === node.id);
    if (targetStep) {
      setEditingNode(targetStep);
    }
  };

  // Mutations
  const createStepMutation = useMutation({
    mutationFn: (data: any) => workflowsService.createStep(activeWorkflow!.id, data),
    onSuccess: (newStep) => {
      queryClient.invalidateQueries({ queryKey: ['workflow-steps', activeWorkflow?.id] });
      setEditingNode(newStep);
    },
  });


  const deleteStepMutation = useMutation({
    mutationFn: workflowsService.deleteStep,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow-steps', activeWorkflow?.id] });
      setEditingNode(null);
    },
  });

  const handleAddStep = (type: string, label: string) => {
    if (!activeWorkflow) return;
    createStepMutation.mutate({
      step_name: label,
      step_type: type,
      step_order: steps.length + 1,
      assignee_type: 'none',
      is_active: true,
    });
  };

  const handleDeleteStep = (stepId: number) => {
    if (confirm('Are you sure you want to delete this step?')) {
      deleteStepMutation.mutate(stepId);
    }
  };



  const isWorkspaceLoading = formQuery.isLoading || workflowsQuery.isLoading || stepsQuery.isLoading;

  if (isWorkspaceLoading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-slate-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mb-4" />
        <span>Loading Workflow Builder workspace...</span>
      </div>
    );
  }

  if (formQuery.isError) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-left">
        <CardContent className="p-5 text-rose-700 font-medium text-sm text-center">
          Error loading builder workspace. Please check the URL and backend connectivity.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex-1 flex overflow-hidden w-full h-full">
        {/* Left toolbox */}
        <WorkflowToolbox
          onAddStep={handleAddStep}
          disabled={createStepMutation.isPending}
        />

        {/* Center canvas */}
        <WorkflowCanvas
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          onDropStep={handleAddStep}
        />

        {/* Right properties panel (collapsible) */}
        {isPropertiesExpanded && (
          <StepPropertiesPanel 
            onDeleteStep={handleDeleteStep}
            isDeleting={deleteStepMutation.isPending}
          />
        )}
    </div>
  );
};
export default WorkflowBuilderWorkspace;
