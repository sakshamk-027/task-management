"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import type { Task, TaskStatus } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCard } from "./TaskCard";

type ByStatus = Record<TaskStatus, Task[]>;

function group(tasks: Task[]): ByStatus {
  const out: ByStatus = { todo: [], in_progress: [], in_review: [], done: [] };
  for (const t of tasks) out[t.status].push(t);
  for (const s of TASK_STATUSES) out[s].sort((a, b) => a.position - b.position);
  return out;
}

function flatten(b: ByStatus): Task[] {
  return TASK_STATUSES.flatMap((s) => b[s]);
}

function findColumn(b: ByStatus, taskOrColId: string): TaskStatus | null {
  if (taskOrColId.startsWith("col:")) return taskOrColId.slice(4) as TaskStatus;
  for (const s of TASK_STATUSES) {
    if (b[s].some((t) => t.id === taskOrColId)) return s;
  }
  return null;
}

export function KanbanBoard({
  tasks,
  currentUserId,
  isAdmin,
  onMove,
  onTaskClick,
  onAddTask,
}: {
  tasks: Task[];
  currentUserId: string;
  isAdmin: boolean;
  onMove: (taskId: string, status: TaskStatus, position: number) => Promise<void>;
  onTaskClick: (task: Task) => void;
  onAddTask?: (status: TaskStatus) => void;
}) {
  const [board, setBoard] = useState<ByStatus>(() => group(tasks));
  const [activeId, setActiveId] = useState<string | null>(null);
  const boardRef = useRef(board);
  boardRef.current = board;

  useEffect(() => {
    setBoard(group(tasks));
  }, [tasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const activeTask = useMemo(
    () => (activeId ? flatten(board).find((t) => t.id === activeId) ?? null : null),
    [activeId, board],
  );

  function canDrag(task: Task) {
    return isAdmin || task.assignee?.id === currentUserId;
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const current = boardRef.current;
    const activeColId = findColumn(current, String(active.id));
    const overColId = findColumn(current, String(over.id));
    if (!activeColId || !overColId || activeColId === overColId) return;

    setBoard((prev) => {
      const fromCol = prev[activeColId];
      const toCol = prev[overColId];
      const activeIndex = fromCol.findIndex((t) => t.id === active.id);
      if (activeIndex === -1) return prev;
      const moving = fromCol[activeIndex];

      const overIsCol = String(over.id).startsWith("col:");
      const overIndex = overIsCol ? toCol.length : toCol.findIndex((t) => t.id === over.id);
      const insertAt = overIndex < 0 ? toCol.length : overIndex;

      const updated = { ...moving, status: overColId };
      return {
        ...prev,
        [activeColId]: fromCol.filter((t) => t.id !== active.id),
        [overColId]: [...toCol.slice(0, insertAt), updated, ...toCol.slice(insertAt)],
      };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const current = boardRef.current;
    const activeColId = findColumn(current, String(active.id));
    const overColId = findColumn(current, String(over.id));
    if (!activeColId || !overColId) return;

    let finalBoard = current;
    if (activeColId === overColId) {
      const col = current[activeColId];
      const oldIndex = col.findIndex((t) => t.id === active.id);
      const overIsCol = String(over.id).startsWith("col:");
      const newIndex = overIsCol
        ? col.length - 1
        : col.findIndex((t) => t.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        finalBoard = { ...current, [activeColId]: arrayMove(col, oldIndex, newIndex) };
        setBoard(finalBoard);
        boardRef.current = finalBoard;
      }
    }

    const targetCol = finalBoard[overColId];
    const idx = targetCol.findIndex((t) => t.id === active.id);
    if (idx === -1) return;

    const before = idx > 0 ? targetCol[idx - 1].position : null;
    const after = idx < targetCol.length - 1 ? targetCol[idx + 1].position : null;
    let newPosition: number;
    if (before === null && after === null) newPosition = 1024;
    else if (before === null) newPosition = (after as number) - 1024;
    else if (after === null) newPosition = before + 1024;
    else newPosition = (before + after) / 2;

    onMove(String(active.id), overColId, newPosition).catch(() => {
      setBoard(group(tasks));
    });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {TASK_STATUSES.map((s) => (
          <KanbanColumn
            key={s}
            status={s}
            tasks={board[s]}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-[264px]">
            <TaskCard task={activeTask} canDrag={canDrag(activeTask)} isOverlay />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
