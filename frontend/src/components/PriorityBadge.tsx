import clsx from "clsx";
import type { TaskPriority } from "@/lib/types";
import { PRIORITY_LABEL } from "@/lib/types";

const COLOR: Record<TaskPriority, string> = {
  low: "text-priority-low",
  medium: "text-priority-medium",
  high: "text-priority-high",
  urgent: "text-priority-urgent",
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      title={`Priority: ${PRIORITY_LABEL[priority]}`}
      className={clsx("inline-flex items-center gap-1 text-[11px]", COLOR[priority])}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {PRIORITY_LABEL[priority]}
    </span>
  );
}
