"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { STATE_CONFIG, STATE_ORDER } from "@/config/states";
import {
  useModelDefinitions,
  useModelInstances,
  useUpdateInstanceState,
} from "@/lib/query/hooks";
import type { ModelInstance, ModelState } from "@/lib/domain/types";

function WorkflowCard({
  instance,
  modelName,
}: {
  instance: ModelInstance;
  modelName: string;
}) {
  const t = useTranslations("Instance");
  const tStates = useTranslations("States");
  const updateState = useUpdateInstanceState();
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: instance.id });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <Card ref={setNodeRef} style={style} className={cn(isDragging && "opacity-50")}>
      <CardContent className="flex flex-col gap-2 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium">{modelName}</span>
          <button
            type="button"
            aria-label={t("moveTo")}
            className="cursor-grab touch-none text-muted-foreground"
            {...listeners}
            {...attributes}
          >
            <GripVertical className="size-4" aria-hidden="true" />
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{t("moveTo")}</span>
          <Select
            items={Object.fromEntries(
              STATE_ORDER.map((state) => [
                state,
                tStates(STATE_CONFIG[state].messageKey),
              ]),
            )}
            value={instance.state}
            onValueChange={(value) =>
              updateState.mutate(
                { id: instance.id, state: value as ModelState },
                { onError: (error) => toast.error(error.message) },
              )
            }
          >
            <SelectTrigger size="sm" className="w-auto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATE_ORDER.map((state) => (
                <SelectItem key={state} value={state}>
                  {tStates(STATE_CONFIG[state].messageKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </CardContent>
    </Card>
  );
}

function WorkflowColumn({
  state,
  children,
}: {
  state: ModelState;
  children: ReactNode;
}) {
  const tStates = useTranslations("States");
  const { setNodeRef, isOver } = useDroppable({ id: state });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-40 flex-col gap-2 rounded-lg border p-3",
        isOver && "border-primary bg-accent/40",
      )}
    >
      <h2 className="text-sm font-semibold">
        {tStates(STATE_CONFIG[state].messageKey)}
      </h2>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}

export function WorkflowBoard() {
  const t = useTranslations("Workflow");
  const { data: instances = [] } = useModelInstances();
  const { data: definitions = [] } = useModelDefinitions();
  const updateState = useUpdateInstanceState();

  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const definition of definitions) map.set(definition.id, definition.name);
    return map;
  }, [definitions]);

  const byState = useMemo(() => {
    const grouped: Record<ModelState, ModelInstance[]> = {
      unbuilt: [],
      building: [],
      painting: [],
      finished: [],
    };
    for (const instance of instances) grouped[instance.state].push(instance);
    return grouped;
  }, [instances]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const newState = over.id as ModelState;
    const instance = instances.find((i) => i.id === active.id);
    if (!instance || instance.state === newState) return;
    updateState.mutate(
      { id: instance.id, state: newState },
      { onError: (error) => toast.error(error.message) },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{t("description")}</p>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATE_ORDER.map((state) => (
            <WorkflowColumn key={state} state={state}>
              {byState[state].length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("empty")}</p>
              ) : (
                byState[state].map((instance) => (
                  <WorkflowCard
                    key={instance.id}
                    instance={instance}
                    modelName={nameById.get(instance.modelDefinitionId) ?? ""}
                  />
                ))
              )}
            </WorkflowColumn>
          ))}
        </div>
      </DndContext>
    </div>
  );
}
