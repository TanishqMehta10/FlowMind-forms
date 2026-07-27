import React from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
} from '@xyflow/react';
import type {
  Node,
  Edge,
  OnNodesChange,
  OnEdgesChange,
} from '@xyflow/react';
import { WorkflowNode } from './WorkflowNode';
import '@xyflow/react/dist/style.css';

interface WorkflowCanvasProps {
  nodes: Node[];
  edges: Edge[];
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  onNodeClick: (event: React.MouseEvent, node: Node) => void;
  onDropStep?: (type: string, label: string) => void;
}

const nodeTypes = {
  workflowNode: WorkflowNode,
};

const WorkflowCanvasInner: React.FC<WorkflowCanvasProps> = ({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onNodeClick,
  onDropStep,
}) => {
  const { screenToFlowPosition } = useReactFlow();

  const onDragOver = React.useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = React.useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');

      // check if the dropped element is valid
      if (typeof type === 'undefined' || !type) {
        return;
      }

      // Convert screen coordinates into React Flow coordinates
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      console.log('Workflow step dropped at position:', position);

      let label = 'New Step';
      if (type === 'start') label = 'Start Node';
      else if (type === 'approval') label = 'Approval Step';
      else if (type === 'task') label = 'Task Step';
      else if (type === 'email') label = 'Email Step';
      else if (type === 'webhook') label = 'Webhook Step';
      else if (type === 'end') label = 'End Node';

      if (onDropStep) {
        onDropStep(type, label);
      }
    },
    [screenToFlowPosition, onDropStep]
  );

  return (
    <div className="absolute inset-0 bg-slate-50 overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        onDragOver={onDragOver}
        onDrop={onDrop}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        style={{ width: '100%', height: '100%' }}
      >
        <Controls />
        <MiniMap zoomable pannable />
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
      </ReactFlow>
    </div>
  );
};

export const WorkflowCanvas: React.FC<WorkflowCanvasProps> = (props) => {
  return (
    <div className="flex-1 h-full w-full min-h-0 relative">
      <ReactFlowProvider>
        <WorkflowCanvasInner {...props} />
      </ReactFlowProvider>
    </div>
  );
};

export default WorkflowCanvas;
