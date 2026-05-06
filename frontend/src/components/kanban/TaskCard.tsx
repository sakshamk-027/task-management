"use client";

import { useEffect, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { Avatar } from "@/components/Avatar";
import { PriorityBadge } from "@/components/PriorityBadge";
import type { Task } from "@/lib/types";

export function TaskCard({
  task,
  canDrag,
  onClick,
  isOverlay,
}: {
  task: Task;
  canDrag: boolean;
  onClick?: () => void;
  isOverlay?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id, disabled: !canDrag || isOverlay });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  // dnd-kit's PointerSensor does NOT suppress the synthetic click that the
  // browser fires on mouseup. Without this, every drag-and-drop is followed
  // by an unwanted `onClick` (which opens the task modal). Track when a drag
  // just happened so we can swallow the next click.
  const justDragged = useRef(false);
  useEffect(() => {
    if (isDragging) justDragged.current = true;
  }, [isDragging]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    onClick?.();
  };

  const due = task.due_date ? new Date(task.due_date) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdue = due && task.status !== "done" && due < today;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleClick}
      className={clsx(
        "card p-3 select-none transition-shadow",
        canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        isDragging && "opacity-40",
        isOverlay && "shadow-2xl ring-1 ring-accent",
        "hover:border-accent/60",
      )}
    >
      <div className="text-sm text-ink leading-snug mb-2 line-clamp-3">
        {task.title}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <PriorityBadge priority={task.priority} />
          {due && (
            <span
              className={clsx(
                "text-[11px]",
                overdue ? "text-priority-urgent" : "text-ink-mute",
              )}
            >
              {due.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </span>
          )}
        </div>
        {task.assignee ? (
          <Avatar name={task.assignee.full_name} seed={task.assignee.id} />
        ) : (
          <span
            className="w-5 h-5 rounded-full border border-dashed border-line"
            title="Unassigned"
          />
        )}
      </div>
    </div>
  );
}
