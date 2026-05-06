"use client";

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import clsx from "clsx";
import type { Task, TaskStatus } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";
import { TaskCard } from "./TaskCard";

const STATUS_COLOR: Record<TaskStatus, string> = {
  todo: "bg-status-todo",
  in_progress: "bg-status-progress",
  in_review: "bg-status-review",
  done: "bg-status-done",
};

export function KanbanColumn({
  status,
  tasks,
  currentUserId,
  isAdmin,
  onTaskClick,
  onAddTask,
}: {
  status: TaskStatus;
  tasks: Task[];
  currentUserId: string;
  isAdmin: boolean;
  onTaskClick: (task: Task) => void;
  onAddTask?: (status: TaskStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${status}` });

  return (
    <div className="flex flex-col w-[280px] shrink-0">
      <div className="flex items-center justify-between px-2 mb-2">
        <div className="flex items-center gap-2">
          <span className={clsx("w-2 h-2 rounded-full", STATUS_COLOR[status])} />
          <h3 className="text-sm font-medium text-ink">{STATUS_LABEL[status]}</h3>
          <span className="text-xs text-ink-mute">{tasks.length}</span>
        </div>
        {isAdmin && onAddTask && (
          <button
            onClick={() => onAddTask(status)}
            className="text-ink-mute hover:text-ink text-lg leading-none px-1.5"
            title="New task"
            aria-label="New task"
          >
            +
          </button>
        )}
      </div>
      <div
        ref={setNodeRef}
        className={clsx(
          "rounded-lg border border-line bg-bg-elev/50 p-2 min-h-[200px] flex flex-col gap-2 transition-colors",
          isOver && "border-accent bg-accent/5",
        )}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              canDrag={isAdmin || task.assignee?.id === currentUserId}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div className="text-center text-xs text-ink-mute py-6 select-none">
            Drop here
          </div>
        )}
      </div>
    </div>
  );
}
