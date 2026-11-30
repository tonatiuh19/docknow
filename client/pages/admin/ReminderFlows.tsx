import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Bell,
  GitBranch,
  Loader2,
  Mail,
  Play,
  Workflow,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import MetaHelmet from "@/components/MetaHelmet";
import { Badge } from "@/components/ui/badge";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchHostReminderFlows } from "@/store/slices/hostTasksSlice";
import type { HostReminderFlow, HostReminderFlowStep } from "@shared/api";

type FlowNodeData = {
  kind: "start" | "step";
  title: string;
  subtitle?: string;
  meta?: string;
  stepType?: HostReminderFlowStep["stepType"];
};

type FlowNode = Node<FlowNodeData, "flowNode">;

function formatDelay(
  minutes: number,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string {
  if (!minutes || minutes <= 0) return t("admin.reminderFlows.delayImmediate");
  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return t("admin.reminderFlows.delayDays", { count: days });
  }
  if (minutes % 60 === 0) {
    return t("admin.reminderFlows.delayHours", { count: minutes / 60 });
  }
  return t("admin.reminderFlows.delayMinutes", { count: minutes });
}

function humanizeTrigger(trigger: string): string {
  return trigger
    .replace(/[_.-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function FlowDiagramNode({ data }: NodeProps<FlowNode>) {
  const isStart = data.kind === "start";
  const isEmail = data.stepType === "send_email";
  const Icon = isStart ? Play : isEmail ? Mail : Bell;

  return (
    <div
      className={cn(
        "min-w-[200px] max-w-[260px] rounded-xl border bg-card shadow-sm transition-shadow",
        isStart
          ? "border-primary/40 ring-2 ring-primary/15"
          : "border-border hover:shadow-md",
      )}
    >
      {!isStart && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-2.5 !w-2.5 !border-2 !border-background !bg-primary"
        />
      )}
      <div
        className={cn(
          "flex items-center gap-2 rounded-t-xl border-b px-3 py-2",
          isStart
            ? "border-primary/20 bg-primary/10"
            : "border-border bg-muted/40",
        )}
      >
        <div
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-lg",
            isStart ? "bg-primary text-primary-foreground" : "bg-card text-primary",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {data.title}
          </p>
        </div>
      </div>
      <div className="space-y-1 px-3 py-2.5">
        {data.subtitle && (
          <p className="text-sm font-medium leading-snug text-foreground">
            {data.subtitle}
          </p>
        )}
        {data.meta && (
          <p className="text-xs text-muted-foreground">{data.meta}</p>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-background !bg-primary"
      />
    </div>
  );
}

const nodeTypes = { flowNode: FlowDiagramNode };

function buildGraph(
  flow: HostReminderFlow,
  t: (key: string, opts?: Record<string, unknown>) => string,
): { nodes: FlowNode[]; edges: Edge[] } {
  const sorted = [...flow.steps].sort((a, b) => a.stepOrder - b.stepOrder);
  const xGap = 280;
  const y = 80;

  const nodes: FlowNode[] = [
    {
      id: "start",
      type: "flowNode",
      position: { x: 0, y },
      data: {
        kind: "start",
        title: t("admin.reminderFlows.start"),
        subtitle: humanizeTrigger(flow.triggerEvent),
        meta: t("admin.reminderFlows.trigger"),
      },
      draggable: false,
      selectable: false,
    },
  ];

  const edges: Edge[] = [];
  let prevId = "start";

  sorted.forEach((step, index) => {
    const id = `step-${step.id}`;
    const stepLabel =
      step.label?.trim() ||
      step.subject?.trim() ||
      t(`admin.reminderFlows.stepTypes.${step.stepType}`);

    nodes.push({
      id,
      type: "flowNode",
      position: { x: (index + 1) * xGap, y },
      data: {
        kind: "step",
        title: t("admin.reminderFlows.step", { order: step.stepOrder }),
        subtitle: stepLabel,
        meta: `${t(`admin.reminderFlows.stepTypes.${step.stepType}`)} · ${formatDelay(step.delayMinutes, t)}`,
        stepType: step.stepType,
      },
      draggable: false,
      selectable: false,
    });

    edges.push({
      id: `e-${prevId}-${id}`,
      source: prevId,
      target: id,
      type: "smoothstep",
      animated: true,
      style: { stroke: "hsl(var(--primary))", strokeWidth: 2 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: "hsl(var(--primary))",
        width: 18,
        height: 18,
      },
    });
    prevId = id;
  });

  return { nodes, edges };
}

const canvasStyle: CSSProperties = {
  backgroundImage:
    "linear-gradient(160deg, hsl(var(--primary) / 0.06) 0%, hsl(var(--background)) 42%, hsl(var(--muted) / 0.35) 100%)",
};

export default function AdminReminderFlows() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { reminderFlows, reminderFlowsLoading, error } = useAppSelector(
    (s) => s.hostTasks,
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    void dispatch(fetchHostReminderFlows());
  }, [dispatch]);

  useEffect(() => {
    if (reminderFlows.length === 0) {
      setSelectedId(null);
      return;
    }
    if (
      selectedId == null ||
      !reminderFlows.some((f) => f.id === selectedId)
    ) {
      setSelectedId(reminderFlows[0].id);
    }
  }, [reminderFlows, selectedId]);

  const selectedFlow = useMemo(
    () => reminderFlows.find((f) => f.id === selectedId) ?? null,
    [reminderFlows, selectedId],
  );

  const { nodes, edges } = useMemo(() => {
    if (!selectedFlow) return { nodes: [] as FlowNode[], edges: [] as Edge[] };
    return buildGraph(selectedFlow, t);
  }, [selectedFlow, t]);

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.reminderFlows.title")} />
      <AdminPageHeader
        icon={Workflow}
        title={t("admin.reminderFlows.title")}
        description={t("admin.reminderFlows.subtitle")}
        badge={
          reminderFlows.length > 0 ? (
            <Badge variant="secondary">
              {t("admin.reminderFlows.flowCount", {
                count: reminderFlows.length,
              })}
            </Badge>
          ) : undefined
        }
      />

      {error && (
        <div className="mb-4">
          <AdminErrorMessage error={error} />
        </div>
      )}

      {reminderFlowsLoading && reminderFlows.length === 0 ? (
        <AdminSectionCard>
          <div className="flex items-center gap-2 py-12 justify-center text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            {t("admin.reminderFlows.loading")}
          </div>
        </AdminSectionCard>
      ) : reminderFlows.length === 0 ? (
        <AdminSectionCard>
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
              <GitBranch className="h-5 w-5 text-primary" />
            </div>
            <p className="text-base font-semibold text-foreground">
              {t("admin.reminderFlows.empty")}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {t("admin.reminderFlows.emptyHint")}
            </p>
          </div>
        </AdminSectionCard>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
          <AdminSectionCard
            title={t("admin.reminderFlows.listTitle")}
            icon={GitBranch}
            className="lg:w-80 lg:shrink-0"
          >
            <ul className="space-y-1.5 max-h-[40vh] lg:max-h-[calc(100vh-16rem)] overflow-y-auto pr-1">
              {reminderFlows.map((flow) => {
                const selected = flow.id === selectedId;
                return (
                  <li key={flow.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(flow.id)}
                      className={cn(
                        "w-full rounded-xl border px-3 py-2.5 text-left transition-colors",
                        selected
                          ? "border-primary/40 bg-primary/10 shadow-sm"
                          : "border-transparent bg-muted/30 hover:bg-muted/60 hover:border-border",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground leading-snug">
                          {flow.name}
                        </p>
                        <Badge
                          variant={flow.isActive ? "default" : "secondary"}
                          className="shrink-0 text-[10px] px-1.5 py-0"
                        >
                          {flow.isActive
                            ? t("admin.reminderFlows.active")
                            : t("admin.reminderFlows.inactive")}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground truncate">
                        {humanizeTrigger(flow.triggerEvent)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {t("admin.reminderFlows.steps", {
                          count: flow.steps.length,
                        })}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </AdminSectionCard>

          <AdminSectionCard
            title={
              selectedFlow
                ? selectedFlow.name
                : t("admin.reminderFlows.canvasTitle")
            }
            description={
              selectedFlow?.description ||
              (selectedFlow
                ? `${t("admin.reminderFlows.trigger")}: ${humanizeTrigger(selectedFlow.triggerEvent)}`
                : undefined)
            }
            icon={Workflow}
            className="min-w-0 flex-1"
            toolbar={
              selectedFlow ? (
                <Badge variant="outline" className="font-normal">
                  {t("admin.reminderFlows.steps", {
                    count: selectedFlow.steps.length,
                  })}
                </Badge>
              ) : undefined
            }
          >
            {!selectedFlow ? (
              <div className="flex flex-col items-center justify-center gap-2 py-20 text-center">
                <p className="text-sm font-medium text-foreground">
                  {t("admin.reminderFlows.selectPrompt")}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("admin.reminderFlows.selectPromptHint")}
                </p>
              </div>
            ) : selectedFlow.steps.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <div
                  className="h-[320px] w-full overflow-hidden rounded-xl border border-border"
                  style={canvasStyle}
                >
                  <ReactFlow
                    key={`empty-${selectedFlow.id}`}
                    nodes={nodes}
                    edges={edges}
                    nodeTypes={nodeTypes}
                    fitView
                    fitViewOptions={{ padding: 0.35 }}
                    nodesDraggable={false}
                    nodesConnectable={false}
                    elementsSelectable={false}
                    panOnScroll
                    minZoom={0.4}
                    maxZoom={1.5}
                    proOptions={{ hideAttribution: true }}
                  >
                    <Background
                      variant={BackgroundVariant.Dots}
                      gap={18}
                      size={1}
                      color="hsl(var(--border))"
                    />
                    <Controls
                      showInteractive={false}
                      className="!rounded-lg !border !border-border !bg-card !shadow-sm [&>button]:!border-border [&>button]:!bg-card [&>button]:!fill-foreground"
                    />
                  </ReactFlow>
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("admin.reminderFlows.noSteps")}
                </p>
              </div>
            ) : (
              <div
                className="h-[min(70vh,560px)] w-full overflow-hidden rounded-xl border border-border"
                style={canvasStyle}
              >
                <ReactFlow
                  key={selectedFlow.id}
                  nodes={nodes}
                  edges={edges}
                  nodeTypes={nodeTypes}
                  fitView
                  fitViewOptions={{ padding: 0.28 }}
                  nodesDraggable={false}
                  nodesConnectable={false}
                  elementsSelectable={false}
                  panOnScroll
                  minZoom={0.35}
                  maxZoom={1.6}
                  proOptions={{ hideAttribution: true }}
                >
                  <Background
                    variant={BackgroundVariant.Dots}
                    gap={18}
                    size={1}
                    color="hsl(var(--border))"
                  />
                  <Controls
                    showInteractive={false}
                    className="!rounded-lg !border !border-border !bg-card !shadow-sm [&>button]:!border-border [&>button]:!bg-card [&>button]:!fill-foreground"
                  />
                  <MiniMap
                    pannable
                    zoomable
                    className="!rounded-lg !border !border-border !bg-card/90 !shadow-sm"
                    maskColor="hsl(var(--foreground) / 0.06)"
                    nodeColor={(node) => {
                      const data = node.data as FlowNodeData | undefined;
                      if (data?.kind === "start") return "hsl(var(--primary))";
                      return "hsl(var(--muted-foreground) / 0.45)";
                    }}
                  />
                </ReactFlow>
              </div>
            )}

            {selectedFlow && selectedFlow.steps.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-normal">
                  {t("admin.reminderFlows.trigger")}:{" "}
                  {humanizeTrigger(selectedFlow.triggerEvent)}
                </Badge>
                <Badge
                  variant={selectedFlow.isActive ? "default" : "secondary"}
                >
                  {selectedFlow.isActive
                    ? t("admin.reminderFlows.active")
                    : t("admin.reminderFlows.inactive")}
                </Badge>
              </div>
            )}
          </AdminSectionCard>
        </div>
      )}
    </AdminLayout>
  );
}
