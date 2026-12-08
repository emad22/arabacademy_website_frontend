"use client";

import React, { useState, useEffect } from "react";
import type { CalendarTeacher, TeacherDaySchedule } from "@/types/calendar";
import { updateTeacherWorkingHours } from "@/lib/calendarApi";

const DAYS_OF_WEEK = [
  { key: "Monday", en: "Monday", ar: "Monday" },
  { key: "Tuesday", en: "Tuesday", ar: "Tuesday" },
  { key: "Wednesday", en: "Wednesday", ar: "Wednesday" },
  { key: "Thursday", en: "Thursday", ar: "Thursday" },
  { key: "Friday", en: "Friday", ar: "Friday" },
  { key: "Saturday", en: "Saturday", ar: "Saturday" },
  { key: "Sunday", en: "Sunday", ar: "Sunday" },
];

// Generate 30-min time options (00:00 to 24:00)
const TIME_OPTIONS: string[] = [];
for (let h = 0; h < 24; h++) {
  const hh = String(h).padStart(2, "0");
  TIME_OPTIONS.push(`${hh}:00`);
  TIME_OPTIONS.push(`${hh}:30`);
}
TIME_OPTIONS.push("24:00");

interface Props {
  isOpen: boolean;
  onClose: () => void;
  teachers: CalendarTeacher[];
  initialTeacherId?: number | null;
  onTeacherUpdated?: (updatedTeacher: CalendarTeacher) => void;
}

type DayFormState = {
  is_off: boolean;
  start_time: string;
  end_time: string;
};

export default function TeacherWorkingHoursModal({
  isOpen,
  onClose,
  teachers,
  initialTeacherId,
  onTeacherUpdated,
}: Props) {
  const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(null);
  const [scheduleState, setScheduleState] = useState<Record<string, DayFormState>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Initialize selected teacher
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSuccess(null);
      const targetId =
        initialTeacherId ||
        (teachers.length > 0 ? teachers[0].id : null);
      setSelectedTeacherId(targetId);
    }
  }, [isOpen, initialTeacherId, teachers]);

  // Load schedule when selected teacher changes
  useEffect(() => {
    if (!selectedTeacherId) return;
    const teacher = teachers.find((t) => t.id === selectedTeacherId);
    if (!teacher) return;

    const initial: Record<string, DayFormState> = {};
    for (const d of DAYS_OF_WEEK) {
      const daySched: TeacherDaySchedule | undefined = teacher.schedule?.[d.key];
      initial[d.key] = {
        is_off: daySched?.is_off ?? false,
        start_time: daySched?.start_time || "09:00",
        end_time: daySched?.end_time || "17:00",
      };
    }
    setScheduleState(initial);
  }, [selectedTeacherId, teachers]);

  if (!isOpen) return null;

  const currentTeacher = teachers.find((t) => t.id === selectedTeacherId);

  const handleToggleOff = (dayKey: string) => {
    setScheduleState((prev) => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        is_off: !prev[dayKey]?.is_off,
      },
    }));
  };

  const handleTimeChange = (
    dayKey: string,
    field: "start_time" | "end_time",
    val: string
  ) => {
    setScheduleState((prev) => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        [field]: val,
      },
    }));
  };

  // Presets
  const applyStandardWeek = () => {
    setScheduleState((prev) => {
      const next = { ...prev };
      for (const d of DAYS_OF_WEEK) {
        if (d.key === "Friday" || d.key === "Saturday") {
          next[d.key] = { is_off: true, start_time: "09:00", end_time: "17:00" };
        } else {
          next[d.key] = { is_off: false, start_time: "09:00", end_time: "17:00" };
        }
      }
      return next;
    });
  };

  const applyFullDayAll = () => {
    setScheduleState((prev) => {
      const next = { ...prev };
      for (const d of DAYS_OF_WEEK) {
        next[d.key] = { is_off: false, start_time: "00:00", end_time: "24:00" };
      }
      return next;
    });
  };

  const copyMondayToAllWorking = () => {
    const mon = scheduleState["Monday"];
    if (!mon) return;
    setScheduleState((prev) => {
      const next = { ...prev };
      for (const d of DAYS_OF_WEEK) {
        if (!next[d.key]?.is_off) {
          next[d.key] = {
            ...next[d.key],
            start_time: mon.start_time,
            end_time: mon.end_time,
          };
        }
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedTeacherId) return;
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await updateTeacherWorkingHours(selectedTeacherId, scheduleState);
      if (res.success && res.data) {
        setSuccess(`Working hours for ${res.data.name} updated successfully!`);
        if (onTeacherUpdated) {
          onTeacherUpdated(res.data);
        }
        setTimeout(() => {
          setSuccess(null);
          onClose();
        }, 1200);
      } else {
        setError(res.message || "Failed to update working hours");
      }
    } catch (e: any) {
      setError(e.message || "An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  };

  // Calculate day duration in hours
  const getDayDuration = (start: string, end: string, isOff: boolean): string => {
    if (isOff) return "Off";
    const [sh, sm] = (start || "00:00").split(":").map(Number);
    const [eh, em] = (end || "24:00").split(":").map(Number);
    const diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff <= 0) return "0 hrs";
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hrs`;
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-gray-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-850">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400 text-lg border border-teal-200/60 dark:border-teal-800">
              ⏱️
            </span>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                Teacher Working Hours & Schedule
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Teacher Working Hours & Off Days Schedule
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200 transition"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Teacher Selector */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Select Teacher
            </label>
            <select
              value={selectedTeacherId || ""}
              onChange={(e) => setSelectedTeacherId(Number(e.target.value))}
              className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} {t.status ? `(${t.status})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Teacher Info Card & Quick Presets */}
          {currentTeacher && (
            <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3.5 dark:border-teal-900/50 dark:bg-teal-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                  ⚡ Quick Presets:
                </div>
                <div className="text-[11px] text-teal-600 dark:text-teal-400">
                  Employee ID: {currentTeacher.appointment_plus_employee_id || currentTeacher.id}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={applyStandardWeek}
                  className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-700 dark:bg-gray-800 dark:text-teal-300 dark:hover:bg-gray-700 transition"
                >
                  💼 Standard Hours (9:00 AM – 5:00 PM, Fri/Sat Off)
                </button>
                <button
                  type="button"
                  onClick={copyMondayToAllWorking}
                  className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-700 dark:bg-gray-800 dark:text-teal-300 dark:hover:bg-gray-700 transition"
                >
                  📋 Copy Monday schedule to remaining days
                </button>
                <button
                  type="button"
                  onClick={applyFullDayAll}
                  className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-700 dark:bg-gray-800 dark:text-teal-300 dark:hover:bg-gray-700 transition"
                >
                  🌐 24 Hours Available
                </button>
              </div>
            </div>
          )}

          {/* Schedule per day table/rows */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-gray-800 dark:text-gray-200">
              Weekly Schedule & Shifts:
            </div>

            <div className="divide-y divide-gray-100 dark:divide-gray-800 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden bg-white dark:bg-gray-850">
              {DAYS_OF_WEEK.map((day) => {
                const state = scheduleState[day.key] || {
                  is_off: false,
                  start_time: "09:00",
                  end_time: "17:00",
                };

                const isOff = state.is_off;
                const duration = getDayDuration(state.start_time, state.end_time, isOff);

                return (
                  <div
                    key={day.key}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 transition-colors ${
                      isOff
                        ? "bg-gray-50/80 dark:bg-gray-900/60 opacity-80"
                        : "bg-white dark:bg-gray-850 hover:bg-teal-50/20"
                    }`}
                  >
                    {/* Day name & toggle */}
                    <div className="flex items-center gap-3 min-w-[170px]">
                      <button
                        type="button"
                        onClick={() => handleToggleOff(day.key)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          isOff
                            ? "bg-red-100 text-red-700 border border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900"
                            : "bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                        }`}
                        title="Click to toggle Working / Day Off"
                      >
                        <span className={`inline-block size-2 rounded-full ${isOff ? "bg-red-500" : "bg-emerald-500"}`} />
                        {isOff ? "Day Off" : "Working Day"}
                      </button>
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {day.ar} <span className="text-xs text-gray-400 font-normal">({day.en})</span>
                      </div>
                    </div>

                    {/* Time Selectors or Off Notice */}
                    {isOff ? (
                      <div className="text-xs font-medium text-red-500 dark:text-red-400 py-1">
                        🏖️ Scheduled day off (Not available for bookings)
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-gray-500 dark:text-gray-400">From:</span>
                          <select
                            value={state.start_time}
                            onChange={(e) =>
                              handleTimeChange(day.key, "start_time", e.target.value)
                            }
                            className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                          >
                            {TIME_OPTIONS.filter((t) => t !== "24:00").map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-gray-500 dark:text-gray-400">To:</span>
                          <select
                            value={state.end_time}
                            onChange={(e) =>
                              handleTimeChange(day.key, "end_time", e.target.value)
                            }
                            className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                          >
                            {TIME_OPTIONS.filter((t) => t !== "00:00").map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>

                        <span className="inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
                          {duration}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Feedback Alerts */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              ⚠️ {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              ✓ {success}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-gray-200 px-5 py-3.5 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-850">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !selectedTeacherId}
            className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 active:scale-95 disabled:opacity-60 transition"
          >
            {saving ? (
              <>
                <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving...
              </>
            ) : (
              <>
                <span>✓</span> Save Working Hours
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
