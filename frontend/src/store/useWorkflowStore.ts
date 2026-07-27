import { create } from 'zustand';
import type { Node, Edge } from '@xyflow/react';
import type { WorkflowStepData } from '../services/workflows.service';

interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNode: Node | null;
  editingNode: WorkflowStepData | null;
  pendingUpdates: Record<number, Partial<WorkflowStepData>>;
  isPropertiesExpanded: boolean;
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  setSelectedNode: (node: Node | null) => void;
  setEditingNode: (step: WorkflowStepData | null) => void;
  updateEditingNode: (properties: Partial<WorkflowStepData>) => void;
  clearPendingUpdates: () => void;
  togglePropertiesExpanded: () => void;
  setPropertiesExpanded: (expanded: boolean) => void;
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  nodes: [],
  edges: [],
  selectedNode: null,
  editingNode: null,
  pendingUpdates: {},
  isPropertiesExpanded: true,
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  setSelectedNode: (node) => set({ selectedNode: node }),
  setEditingNode: (step) => set({ editingNode: step, selectedNode: step ? { id: String(step.id), type: 'workflowNode', position: { x: 0, y: 0 }, data: { label: step.step_name } } : null }),
  updateEditingNode: (properties) =>
    set((state) => {
      if (!state.editingNode) return state;
      const updatedNode = { ...state.editingNode, ...properties };
      return {
        editingNode: updatedNode,
        pendingUpdates: {
          ...state.pendingUpdates,
          [updatedNode.id]: {
            ...(state.pendingUpdates[updatedNode.id] || {}),
            ...properties,
          }
        }
      };
    }),
  clearPendingUpdates: () => set({ pendingUpdates: {} }),
  togglePropertiesExpanded: () => set((state) => ({ isPropertiesExpanded: !state.isPropertiesExpanded })),
  setPropertiesExpanded: (expanded) => set({ isPropertiesExpanded: expanded }),
}));
export default useWorkflowStore;
