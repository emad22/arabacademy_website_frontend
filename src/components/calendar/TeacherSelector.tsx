"use client";

import type { CalendarTeacher } from "@/types/calendar";
import React from "react";

interface Props {
  teachers: CalendarTeacher[];
  selectedId: number | null;
  onChange: (id: number | null) => void;
  loading?: boolean;
}

const TeacherSelector: React.FC<Props> = ({
  teachers,
  selectedId,
  onChange,
  loading = false,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* "All Teachers" pill */}
      <button
        id="teacher-filter-all"
        onClick={() => onChange(null)}
        disabled={loading}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 focus:outline-none disabled:opacity-50 ${
          selectedId === null
            ? "border-brand-500 bg-brand-500 text-white shadow-sm"
            : "border-gray-200 bg-white text-gray-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-brand-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-400"
        }`}
      >
        All Teachers
      </button>

      {/* Per-teacher pills */}
      {teachers.map((teacher) => {
        const isActive = selectedId === teacher.id;
        return (
          <button
            key={teacher.id}
            id={`teacher-filter-${teacher.id}`}
            onClick={() => onChange(teacher.id)}
            disabled={loading}
            title={teacher.email ?? undefined}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 focus:outline-none disabled:opacity-50 ${
              isActive
                ? "border-brand-500 bg-brand-500 text-white shadow-sm"
                : "border-gray-200 bg-white text-gray-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-brand-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-400"
            }`}
          >
            {/* Avatar initials */}
            <span
              className={`flex size-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                isActive
                  ? "bg-white/20 text-white"
                  : "bg-brand-100 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400"
              }`}
            >
              {(teacher.first_name?.[0] ?? "?").toUpperCase()}
            </span>
            {teacher.name}
          </button>
        );
      })}

      {/* Loading skeleton */}
      {loading && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-100 px-3 py-1.5 text-xs font-medium text-transparent dark:border-gray-700 dark:bg-gray-800">
          Loading...
        </span>
      )}
    </div>
  );
};

export default TeacherSelector;
