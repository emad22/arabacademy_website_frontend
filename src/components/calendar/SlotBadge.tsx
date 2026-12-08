"use client";

import type { CalendarSlot } from "@/types/calendar";
import React from "react";

interface Props {
  slots: CalendarSlot[];
  date: string; // "YYYY-MM-DD"
  teacherId: number | null;
  onClick?: () => void;
}

/**
 * Small badge shown in each FullCalendar day cell
 * indicating how many available slots exist for that day.
 */
const SlotBadge: React.FC<Props> = ({ slots, date, teacherId, onClick }) => {
  const count = slots.filter((s) => {
    if (s.date !== date) return false;
    if (teacherId != null && s.teacher_id !== teacherId) return false;
    return true;
  }).length;

  if (count === 0) return null;

  return (
    <button
      type="button"
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      className="mt-0.5 inline-flex cursor-pointer items-center rounded-sm bg-success-50 px-1 py-0.5 text-[10px] font-medium leading-none text-success-700 transition hover:bg-success-100 dark:bg-success-500/15 dark:text-success-400 dark:hover:bg-success-500/25"
      title={`Click to book from ${count} available slot${count !== 1 ? "s" : ""}`}
    >
      {count} free
    </button>
  );
};

export default SlotBadge;
