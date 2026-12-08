"use client";

import dynamic from "next/dynamic";
import React from "react";

const BookingCalendar = dynamic(
  () => import("@/components/calendar/BookingCalendar"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <span className="size-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <span className="text-sm font-medium">Loading calendar…</span>
        </div>
      </div>
    ),
  },
);

export default function CalendarWrapper() {
  return <BookingCalendar />;
}
