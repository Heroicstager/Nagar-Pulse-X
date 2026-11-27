import {
  Background,
  Controls,
  type Edge,
  Handle,
  MarkerType,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { DominoGraphModel, DominoNodeSpec } from '../types';

type DominoFlowNodeData = {
  spec: DominoNodeSpec;
  isSelected: boolean;
};

const DominoStageNode: React.FC<NodeProps<Node<DominoFlowNodeData>>> = ({ data }) => {
  const { spec, isSelected } = data;
  const isTrigger = spec.stage === 'trigger';
  const isDocumented = spec.evidenceType === 'documented-engineering-link';

  const borderClass = isSelected
    ? 'border-cyan-400 ring-2 ring-cyan-500/30'
    : isTrigger
    ? 'border-amber-500/60'
    : isDocumented
    ? 'border-slate-700'
    : 'border-violet-500/50';

  const stageLabel =
    spec.stage === 'trigger'
      ? 'Trigger Event'
      : spec.stage === 'primary_cascade'
      ? 'Primary Cascade'
      : spec.stage === 'secondary_cascade'
      ? 'Secondary Cascade'
      : 'Civic Consequence';

  return (
    <div
      className={`w-[248px] rounded-xl border bg-[#0E1525] p-3.5 text-left shadow-lg transition-colors ${borderClass}`}
    >
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-cyan-400 !border-slate-950" />
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="truncate font-medium text-slate-300">{stageLabel}</span>
        <span className="font-mono tabular-nums text-amber-300 shrink-0">
          Sev {spec.severity}/5
        </span>
      </div>
      <div className="mt-1.5 font-display text-sm font-semibold leading-snug text-white">
        {spec.label}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
        <span className={isDocumented ? 'text-cyan-300' : 'text-violet-300'}>
          {isDocumented ? 'Documented Link' : 'Plausible Risk'}
        </span>
        <span className="truncate max-w-[110px]">{spec.propagationWindow}</span>
      </div>
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-cyan-400 !border-slate-950" />
    </div>
  );
};

const NODE_TYPES = { dominoNode: DominoStageNode };

interface CityDominoGraphProps {
  graph: DominoGraphModel;
  onOptimizeAtNode?: (issueId: string) => void;
  compact?: boolean;
}

export const CityDominoGraph: React.FC<CityDominoGraphProps> = ({
  graph,
  onOptimizeAtNode,
  compact = false,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>(graph.nodes[0]?.id || 'n1');

  useEffect(() => {
    setSelectedNodeId(graph.nodes[0]?.id || 'n1');
  }, [graph]);

  const selectedSpec =
    graph.nodes.find((n) => n.id === selectedNodeId) || graph.nodes[0];

  const flowNodes: Node<DominoFlowNodeData>[] = useMemo(() => {
    return graph.nodes.map((spec, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      // Stagger vertical positions cleanly for readable left-to-right cascade flow
      const x = idx * 295;
      const y = idx % 2 === 0 ? 45 + row * 12 : 175;
      return {
        id: spec.id,
        type: 'dominoNode',
        position: { x: col === 0 && idx > 2 ? idx * 285 : x, y },
        data: { spec, isSelected: spec.id === selectedNodeId },
      };
    });
  }, [graph.nodes, selectedNodeId]);

  const flowEdges: Edge[] = useMemo(() => {
    return graph.edges.map((edge) => {
      const isDocumented = edge.evidenceType === 'documented-engineering-link';
      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        animated: !isDocumented,
        style: {
          stroke: isDocumented ? '#06B6D4' : '#8B5CF6',
          strokeWidth: 2,
          strokeDasharray: isDocumented ? undefined : '6 4',
        },
        labelStyle: {
          fill: '#cbd5e1',
          fontSize: 10,
          fontFamily: 'Plus Jakarta Sans, sans-serif',
        },
        labelBgStyle: {
          fill: '#080E1C',
          fillOpacity: 0.9,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isDocumented ? '#06B6D4' : '#8B5CF6',
        },
      };
    });
  }, [graph.edges]);

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-5 bg-cyan-400 inline-block" />
            <span className="text-slate-200">Documented Engineering Link</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-5 border-t-2 border-dashed border-violet-400 inline-block" />
            <span className="text-slate-200">Plausible Cascade Risk (Contingent)</span>
          </span>
        </div>
        <span className="text-slate-400">Click any node to inspect evidence and intervention points</span>
      </div>

      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-12'}`}>
        <div
          className={`${
            compact ? 'h-[340px]' : 'xl:col-span-8 h-[430px]'
          } w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#060A14]`}
        >
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={NODE_TYPES}
            onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            proOptions={{ hideAttribution: true }}
            nodesDraggable={false}
          >
            <Background color="#1E293B" gap={24} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        {/* Node Explanation Drawer */}
        {selectedSpec && (
          <div
            className={`${
              compact ? '' : 'xl:col-span-4'
            } flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0C1222] p-5`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={
                    selectedSpec.evidenceType === 'documented-engineering-link'
                      ? 'font-medium text-cyan-300'
                      : 'font-medium text-violet-300'
                  }
                >
                  {selectedSpec.evidenceType === 'documented-engineering-link'
                    ? 'Documented Engineering Link'
                    : 'Plausible Cascade Risk'}
                </span>
                <span className="font-mono tabular-nums text-amber-300">
                  Severity {selectedSpec.severity}/5
                </span>
              </div>

              <h3 className="mt-2 font-display text-lg font-semibold text-white">
                {selectedSpec.label}
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Estimated propagation window: {selectedSpec.propagationWindow}
              </p>

              <div className="mt-4 space-y-3 border-t border-slate-800/80 pt-4 text-sm">
                <div>
                  <div className="text-xs font-medium text-slate-400">Failure Mechanism</div>
                  <p className="mt-1 leading-relaxed text-slate-200">{selectedSpec.explanation}</p>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-400">Supporting Evidence & Reference</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {selectedSpec.supportingEvidence}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    Source: {selectedSpec.sourceCitation}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Recommended Chain-Breaker Point
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    {selectedSpec.interventionHint}
                  </p>
                </div>
              </div>
            </div>

            {onOptimizeAtNode && (
              <button
                type="button"
                onClick={() => onOptimizeAtNode(graph.issueId)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 min-h-[42px]"
              >
                <span>Optimize Intervention for This Chain</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Edge Mechanism Summary Table */}
      {!compact && (
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-3">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            <span>Causal vs. Probabilistic Edge Audit</span>
          </div>
          <div className="grid gap-2.5 md:grid-cols-2">
            {graph.edges.map((e) => (
              <div
                key={e.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#080D1A] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-100">{e.label}</span>
                  <span
                    className={
                      e.evidenceType === 'documented-engineering-link'
                        ? 'text-cyan-300 shrink-0'
                        : 'text-violet-300 shrink-0'
                    }
                  >
                    {e.evidenceType === 'documented-engineering-link' ? 'Documented' : 'Plausible'}
                  </span>
                </div>
                <p className="mt-1 text-slate-400">{e.mechanism}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
