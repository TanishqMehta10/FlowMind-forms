import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Mail, GitBranch, Clock, Webhook, Bell, Split, StopCircle, MousePointerClick,
  Play, ZoomIn, ZoomOut, Maximize, Map, Save, CheckSquare2, Sparkles, Terminal,
  type LucideIcon,
} from 'lucide-react';
import { workflowNodes as defaultNodes, workflowEdges as defaultEdges, uid } from '@/lib/data';
import type { WorkflowNode, WorkflowEdge, FormField } from '@/types';
import { useToast } from '@/components/Toast';
import { supabase } from '@/lib/supabase';
import { executeWorkflowOnBackend, generateWorkflowWithAI, apiGetWorkflows, apiUpsertWorkflow } from '@/lib/api';

const nodeMeta: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  trigger: { icon: MousePointerClick, color: '#10B981', bg: 'bg-emerald-50' },
  approval: { icon: CheckSquare2, color: '#6366F1', bg: 'bg-royal-50' },
  email: { icon: Mail, color: '#8B5CF6', bg: 'bg-accent-50' },
  condition: { icon: GitBranch, color: '#F59E0B', bg: 'bg-amber-50' },
  delay: { icon: Clock, color: '#9398AD', bg: 'bg-canvas' },
  webhook: { icon: Webhook, color: '#EF4444', bg: 'bg-coral-50' },
  notification: { icon: Bell, color: '#8B5CF6', bg: 'bg-accent-50' },
  decision: { icon: Split, color: '#F59E0B', bg: 'bg-amber-50' },
  parallel: { icon: Split, color: '#6366F1', bg: 'bg-royal-50' },
  end: { icon: StopCircle, color: '#9398AD', bg: 'bg-canvas' },
};

const statusMeta: Record<string, { ring: string; dot: string; label: string }> = {
  idle: { ring: 'border-ink-300/40', dot: 'bg-ink-300', label: 'Idle' },
  running: { ring: 'border-royal-400', dot: 'bg-royal-500 animate-pulse-soft', label: 'Running' },
  done: { ring: 'border-emerald-400', dot: 'bg-emerald-500', label: 'Done' },
  error: { ring: 'border-coral-400', dot: 'bg-coral-500', label: 'Error' },
};

const paletteNodes = Object.keys(nodeMeta).map((type) => ({
  type,
  label: type.charAt(0).toUpperCase() + type.slice(1),
}));

export function WorkflowTab({
  formId,
  formTitle = 'Untitled Form',
  formDescription = '',
  fields = [],
  saveRef,
  onDirty,
}: {
  formId: string | null;
  formTitle?: string;
  formDescription?: string;
  fields?: FormField[];
  saveRef: React.MutableRefObject<() => Promise<void>>;
  onDirty: () => void;
}) {
  const { toast } = useToast();
  const [nodes, setNodes] = useState<WorkflowNode[]>(defaultNodes);
  const [edges, setEdges] = useState<WorkflowEdge[]>(defaultEdges);
  const [zoom, setZoom] = useState(1);
  const [running, setRunning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [wfId, setWfId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [executionLogs, setExecutionLogs] = useState<Array<{ label: string; status: string; details: string; time: string }>>([]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0, nx: 0, ny: 0 });

  const loadWorkflow = useCallback(async () => {
    if (!formId) {
      setLoading(false);
      return;
    }
    
    try {
      const dataArray = await apiGetWorkflows(formId);
      const data = dataArray?.[0];

      if (data) {
        setWfId(data.id);
        setNodes((data.nodes as WorkflowNode[]) ?? defaultNodes);
        setEdges((data.edges as WorkflowEdge[]) ?? defaultEdges);
      } else {
        const created = await apiUpsertWorkflow({
          name: `${formTitle} Workflow`,
          nodes: defaultNodes,
          edges: defaultEdges,
          form_id: formId,
        });
        if (created) setWfId(created.id);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }, [formId, formTitle]);

  useEffect(() => {
    loadWorkflow();
  }, [loadWorkflow]);

  const onNodeMouseDown = (e: React.MouseEvent, node: WorkflowNode) => {
    e.stopPropagation();
    setDraggingId(node.id);
    dragStart.current = { x: e.clientX, y: e.clientY, nx: node.x, ny: node.y };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!draggingId) return;
    const dx = (e.clientX - dragStart.current.x) / zoom;
    const dy = (e.clientY - dragStart.current.y) / zoom;
    setNodes((prev) =>
      prev.map((n) => (n.id === draggingId ? { ...n, x: dragStart.current.nx + dx, y: dragStart.current.ny + dy } : n))
    );
    setDirty(true);
    onDirty();
  };

  const onMouseUp = () => setDraggingId(null);

  // FastAPI Python Workflow Execution Trigger
  const runWorkflowFastAPI = async () => {
    setRunning(true);
    setExecutionLogs([]);
    toast({ kind: 'info', title: 'Executing FastAPI Workflow Engine', desc: 'Running Python DAG interpreter...' });

    // Stream animated step execution
    for (let i = 0; i < nodes.length; i++) {
      setNodes((prev) =>
        prev.map((n, idx) => {
          if (idx === i) return { ...n, status: 'running' };
          if (idx < i) return { ...n, status: 'done' };
          return n;
        })
      );
      await new Promise((r) => setTimeout(r, 450));
    }

    const res = await executeWorkflowOnBackend(
      formId || 'demo',
      formTitle,
      nodes,
      edges,
      {
        sample_email: 'respondent@university.edu',
        sample_name: 'Jane Student',
        submitted_at: new Date().toISOString(),
      }
    );

    setNodes((prev) => prev.map((n) => ({ ...n, status: 'done' })));
    setRunning(false);

    const logItems = res.logs.map((l) => ({
      label: l.node_label,
      status: l.status,
      details: l.details,
      time: l.timestamp.split(' ')[1] || 'Now',
    }));
    setExecutionLogs(logItems);

    toast({
      kind: 'success',
      title: 'Python Workflow Executed',
      desc: `Status: ${res.status} (${res.executedNodes.length} nodes processed)`,
    });
  };

  // AI Workflow Generator Call
  const generateAIWorkflow = async () => {
    setGenerating(true);
    toast({ kind: 'info', title: 'Designing AI Custom Workflow', desc: `Analyzing form '${formTitle}'…` });

    try {
      const result = await generateWorkflowWithAI(formTitle, formDescription, fields);

      if (result && result.nodes && result.nodes.length > 0) {
        const formattedNodes: WorkflowNode[] = (result.nodes as any[]).map((n, idx) => ({
          id: n.id || `n_${idx + 1}`,
          type: (n.type || 'condition') as any,
          label: n.label || `Step ${idx + 1}`,
          x: n.x ?? n.position?.x ?? 250,
          y: n.y ?? n.position?.y ?? (80 + idx * 110),
          status: 'idle',
        }));

        const formattedEdges: WorkflowEdge[] = (result.edges as any[]).map((e, idx) => ({
          id: e.id || `e_${idx + 1}`,
          from: e.from || e.source,
          to: e.to || e.target,
          label: e.label,
        }));

        setNodes(formattedNodes);
        setEdges(formattedEdges);
        setDirty(true);
        onDirty();

        toast({
          kind: 'success',
          title: 'AI Custom Workflow Generated',
          desc: `Created ${formattedNodes.length}-node DAG graph for ${formTitle}`,
        });
      } else {
        toast({ kind: 'error', title: 'Generation failed', desc: 'Could not construct workflow graph.' });
      }
    } catch (err: any) {
      toast({ kind: 'error', title: 'Generation error', desc: err?.message || 'Failed to generate graph.' });
    } finally {
      setGenerating(false);
    }
  };

  const save = useCallback(async () => {
    try {
      if (!wfId && formId) {
        const created = await apiUpsertWorkflow({
          name: `${formTitle} Workflow`,
          nodes,
          edges,
          form_id: formId,
        });
        if (created) setWfId(created.id);
      } else if (wfId) {
        await apiUpsertWorkflow({
          id: wfId,
          nodes,
          edges,
        });
      }
      setDirty(false);
      toast({ kind: 'success', title: 'Workflow saved' });
    } catch (err: any) {
      toast({ kind: 'error', title: 'Failed to save workflow', desc: err.message });
    }
  }, [wfId, formId, formTitle, nodes, edges, toast]);

  useEffect(() => {
    saveRef.current = save;
  }, [save, saveRef]);

  const nodeById = (id: string) => nodes.find((n) => n.id === id);
  const NODE_W = 168,
    NODE_H = 64;

  if (loading) {
    return (
      <div className="p-8">
        <div className="skeleton h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-ink-300/20 glass">
        <button
          onClick={runWorkflowFastAPI}
          disabled={running}
          className="btn-primary px-3.5 py-2 text-xs"
        >
          <Play className="w-3.5 h-3.5" /> {running ? 'Executing Python Engine…' : 'Run Workflow (FastAPI)'}
        </button>

        <button
          onClick={generateAIWorkflow}
          disabled={generating}
          className="btn-soft px-3.5 py-2 text-xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-royal-600" />{' '}
          {generating ? 'Designing Workflow…' : 'AI Custom Workflow'}
        </button>

        <button
          onClick={save}
          disabled={!dirty}
          className="btn-ghost px-3.5 py-2 text-xs"
        >
          <Save className="w-3.5 h-3.5" /> {dirty ? 'Save *' : 'Saved'}
        </button>

        <div className="h-5 w-px bg-ink-300/30 hidden sm:block" />

        <div className="flex items-center gap-1 clay-sm p-1">
          <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))} className="p-1.5 rounded-lg hover:bg-canvas">
            <ZoomOut className="w-3.5 h-3.5 text-ink-500" />
          </button>
          <span className="text-xs font-semibold text-ink-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((z) => Math.min(2, z + 0.1))} className="p-1.5 rounded-lg hover:bg-canvas">
            <ZoomIn className="w-3.5 h-3.5 text-ink-500" />
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="p-1.5 rounded-lg hover:bg-canvas"
          >
            <Maximize className="w-3.5 h-3.5 text-ink-500" />
          </button>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink-500 hidden md:inline truncate max-w-xs">
            Form: <strong className="text-ink-900">{formTitle}</strong>
          </span>
          <span className="chip bg-emerald-50 text-emerald-600 text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-soft" /> Python FastAPI DAG
          </span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Palette & Execution Log Sidebar */}
        <div className="w-[220px] shrink-0 border-r border-ink-300/20 bg-canvas/30 overflow-y-auto hidden md:flex flex-col p-3 space-y-4">
          <div>
            <p className="label px-1 mb-2">Node Toolbox</p>
            <div className="space-y-1.5">
              {paletteNodes.map((n) => {
                const meta = nodeMeta[n.type] || nodeMeta['condition'];
                const Icon = meta.icon;
                return (
                  <div
                    key={n.type}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-ink-300/30 hover:border-royal-300 hover:shadow-clay-sm transition-all cursor-grab active:cursor-grabbing"
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${meta.bg}`}>
                      <Icon className="w-3.5 h-3.5" style={{ color: meta.color }} />
                    </div>
                    <span className="text-xs font-semibold text-ink-700">{n.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="clay-sm p-3 flex-1 flex flex-col min-h-0 bg-white">
            <div className="flex items-center gap-1.5 mb-2 pb-1.5 border-b border-ink-300/20">
              <Terminal className="w-3.5 h-3.5 text-royal-600" />
              <p className="text-xs font-bold text-ink-900">Python Execution Log</p>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 text-[11px] text-ink-600 font-mono leading-relaxed">
              {executionLogs.length === 0 ? (
                <p className="text-ink-400 italic">Run workflow to stream Python DAG execution logs…</p>
              ) : (
                executionLogs.map((log, idx) => (
                  <div key={idx} className="border-b border-ink-300/10 pb-1.5 last:border-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-royal-700">{log.label}</span>
                      <span className="text-[9px] text-ink-400">{log.time}</span>
                    </div>
                    <p className="text-[10px] text-ink-500">{log.details}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Visual Graph Canvas */}
        <div
          ref={canvasRef}
          className="flex-1 relative overflow-hidden"
          style={{
            backgroundImage: 'radial-gradient(circle, #D5D9E5 1px, transparent 1px)',
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
          >
            {/* SVG Edges */}
            <svg
              className="absolute inset-0 pointer-events-none"
              style={{ width: '3000px', height: '2000px', overflow: 'visible' }}
            >
              {edges.map((edge) => {
                const from = nodeById(edge.from);
                const to = nodeById(edge.to);
                if (!from || !to) return null;
                const x1 = from.x + NODE_W;
                const y1 = from.y + NODE_H / 2;
                const x2 = to.x;
                const y2 = to.y + NODE_H / 2;
                const midX = (x1 + x2) / 2;
                const isFlowing = from.status === 'done';

                return (
                  <g key={edge.id}>
                    <path
                      d={`M${x1},${y1} C${midX},${y1} ${midX},${y2} ${x2},${y2}`}
                      fill="none"
                      stroke={isFlowing ? '#6366F1' : '#C2C6D6'}
                      strokeWidth="2"
                      strokeDasharray={isFlowing ? '6 4' : '0'}
                      className={isFlowing ? 'animate-dash-flow' : ''}
                      strokeLinecap="round"
                    />
                    {edge.label && (
                      <g>
                        <rect
                          x={midX - 35}
                          y={(y1 + y2) / 2 - 10}
                          width="70"
                          height="20"
                          rx="6"
                          fill="white"
                          stroke="#C2C6D6"
                          strokeWidth="1"
                        />
                        <text
                          x={midX}
                          y={(y1 + y2) / 2 + 4}
                          textAnchor="middle"
                          className="fill-ink-600 text-[10px] font-semibold"
                        >
                          {edge.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Nodes */}
            {nodes.map((node) => {
              const meta = nodeMeta[node.type] || nodeMeta['condition'];
              const Icon = meta.icon;
              const status = statusMeta[node.status || 'idle'] || statusMeta['idle'];
              return (
                <div
                  key={node.id}
                  onMouseDown={(e) => onNodeMouseDown(e, node)}
                  className={`absolute rounded-2xl bg-white border-2 shadow-clay select-none cursor-grab active:cursor-grabbing transition-shadow hover:shadow-clay-lg ${status.ring}`}
                  style={{ left: node.x, top: node.y, width: NODE_W, height: NODE_H }}
                >
                  <div className="flex items-center gap-2.5 p-3 h-full">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.bg}`}>
                      <Icon className="w-5 h-5" style={{ color: meta.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">{node.type}</p>
                      <p className="text-xs font-semibold text-ink-900 truncate">{node.label}</p>
                    </div>
                    <span className={`w-2 h-2 rounded-full ${status.dot}`} />
                  </div>
                  <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-ink-300/50" />
                  <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-ink-300/50" />
                </div>
              );
            })}
          </div>

          {/* Canvas Minimap */}
          <div className="absolute bottom-4 right-4 w-44 h-28 clay-sm p-2 bg-white/90 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Map className="w-3 h-3 text-ink-400" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Workflow Map</span>
            </div>
            <div className="relative w-full h-[70px] bg-canvas rounded-lg overflow-hidden border border-ink-300/20">
              {nodes.map((n) => {
                const meta = nodeMeta[n.type] || nodeMeta['condition'];
                return (
                  <div
                    key={n.id}
                    className="absolute w-3 h-2 rounded-sm"
                    style={{
                      left: `${Math.min(90, (n.x / 1200) * 100)}%`,
                      top: `${Math.min(80, (n.y / 600) * 100)}%`,
                      background: meta.color,
                      opacity: n.status === 'done' ? 1 : 0.5,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
