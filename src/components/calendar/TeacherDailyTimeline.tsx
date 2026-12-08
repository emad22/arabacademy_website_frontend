"use client";

import React, { useState, useMemo } from "react";
import { Link } from "@/i18n/navigation";
import type { CalendarAppointment, CalendarTeacher } from "@/types/calendar";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";
import TeacherWorkingHoursModal from "./TeacherWorkingHoursModal";

interface TeacherDailyTimelineProps {
  currentDate: string; // YYYY-MM-DD
  onDateChange: (newDate: string) => void;
  teachers: CalendarTeacher[];
  appointments: CalendarAppointment[];
  onBookSlot: (teacherId: number, date: string, time: string) => void;
  onSelectAppointment: (appointment: CalendarAppointment) => void;
  onTeacherUpdated?: (updatedTeacher: CalendarTeacher) => void;
  loading?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 56; // pixels per hour
const TEACHERS_PER_PAGE = 8;

function formatHourLabel(hour: number): string {
  if (hour === 0) return "12 am";
  if (hour < 12) return `${hour} am`;
  if (hour === 12) return "12 pm";
  return `${hour - 12} pm`;
}

function getDayName(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return days[date.getDay()];
}

function formatDateDisplay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function parseTimeToMinutes(timeStr: string | null | undefined): number {
  if (!timeStr) return 0;
  const parts = timeStr.split(":");
  const h = parseInt(parts[0] || "0", 10);
  const m = parseInt(parts[1] || "0", 10);
  return h * 60 + m;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d + days, 12, 0, 0); // Noon prevents any daylight savings or timezone shifts
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayStr(): string {
  const dt = new Date();
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface ActiveSlotMenu {
  teacherId: number;
  teacherName: string;
  hour: number;
  timeStr: string;
  timeLabel: string;
  top: number;
  left: number;
}

export const TeacherDailyTimeline: React.FC<TeacherDailyTimelineProps> = ({
  currentDate,
  onDateChange,
  teachers,
  appointments,
  onBookSlot,
  onSelectAppointment,
  onTeacherUpdated,
  loading = false,
}) => {
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState<string>("all");
  const [showOnlyWorking, setShowOnlyWorking] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(1); // 1 = normal, 1.25 = zoomed
  const [activeMenu, setActiveMenu] = useState<ActiveSlotMenu | null>(null);
  const [isWorkingHoursOpen, setIsWorkingHoursOpen] = useState<boolean>(false);
  const [workingHoursTeacherId, setWorkingHoursTeacherId] = useState<number | null>(null);

  const dayOfWeek = useMemo(() => getDayName(currentDate), [currentDate]);

  // Appointments grouped by teacher for the current day
  const dayAppointmentsByTeacher = useMemo(() => {
    const map = new Map<number, CalendarAppointment[]>();
    for (const appt of appointments) {
      const tId = Number(appt.teacher?.id);
      if (appt.date === currentDate && !isNaN(tId) && tId > 0) {
        const list = map.get(tId) || [];
        list.push(appt);
        map.set(tId, list);
      }
    }
    return map;
  }, [appointments, currentDate]);

  // Filter teachers: by default only show teachers who are working or have appointments today
  const filteredTeachers = useMemo(() => {
    let list = teachers;
    if (selectedTeacherFilter !== "all") {
      list = list.filter((t) => t.id.toString() === selectedTeacherFilter);
    }
    if (showOnlyWorking) {
      list = list.filter((t) => {
        const sched = t.schedule?.[dayOfWeek];
        const isOff = sched?.is_off ?? false;
        const hasAppts = (dayAppointmentsByTeacher.get(Number(t.id))?.length ?? 0) > 0;
        return !isOff || hasAppts;
      });
    }
    return list;
  }, [teachers, selectedTeacherFilter, showOnlyWorking, dayOfWeek, dayAppointmentsByTeacher]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredTeachers.length / TEACHERS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginatedTeachers = useMemo(() => {
    const start = (currentPage - 1) * TEACHERS_PER_PAGE;
    return filteredTeachers.slice(start, start + TEACHERS_PER_PAGE);
  }, [filteredTeachers, currentPage]);

  // Navigation handlers (Timezone-safe pure date math)
  const handlePrevDay = () => {
    setActiveMenu(null);
    onDateChange(addDays(currentDate, -1));
  };

  const handleNextDay = () => {
    setActiveMenu(null);
    onDateChange(addDays(currentDate, 1));
  };

  const handleToday = () => {
    setActiveMenu(null);
    onDateChange(getTodayStr());
  };

  const rowHeight = HOUR_HEIGHT * zoomLevel;

  return (
    <div className="flex flex-col rounded-2xl border border-gray-200 bg-white shadow-theme-md dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
      {/* ── Top Navigation Bar (AppointmentPlus Style) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 bg-gray-50/70 dark:border-gray-800 dark:bg-gray-900/80">
        <div className="flex items-center gap-3">
          {/* Teacher selector dropdown */}
          <div className="relative">
            <select
              value={selectedTeacherFilter}
              onChange={(e) => {
                setSelectedTeacherFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <option value="all">
                {teachers.length} of {teachers.length} Teachers...
              </option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id.toString()}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Today Button */}
          <button
            onClick={handleToday}
            className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Today
          </button>

          {/* Prev / Next Date navigation */}
          <div className="flex items-center rounded-lg border border-gray-300 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <button
              type="button"
              onClick={handlePrevDay}
              className="flex h-9 w-9 items-center justify-center border-r border-gray-200 text-gray-600 transition hover:bg-gray-50 active:scale-95 cursor-pointer relative z-10 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
              title="Previous Day"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>

            <label className="flex items-center gap-2 px-3 text-xs font-semibold text-gray-800 cursor-pointer dark:text-gray-100 hover:text-brand-600 relative z-10">
              <span>{formatDateDisplay(currentDate)}</span>
              <input
                type="date"
                value={currentDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setActiveMenu(null);
                    onDateChange(e.target.value);
                  }
                }}
                className="sr-only"
              />
              <span className="text-gray-400">📅</span>
            </label>

            <button
              type="button"
              onClick={handleNextDay}
              className="flex h-9 w-9 items-center justify-center border-l border-gray-200 text-gray-600 transition hover:bg-gray-50 active:scale-95 cursor-pointer relative z-10 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
              title="Next Day"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
          
        </div>

        {/* Legend & Zoom */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <span className="size-3 rounded-sm border border-gray-300 bg-white dark:bg-gray-900" />
              Available (Working)
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <span className="size-3 rounded-sm bg-gray-200 dark:bg-gray-800" />
              Day Off
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <span className="size-3 rounded-sm bg-sky-500" />
              Booked
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <span className="size-3 rounded-sm bg-amber-500" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <span className="size-3 rounded-sm bg-red-300 dark:bg-red-700" />
              Cancelled
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <span className="size-3 rounded-sm bg-stone-300 dark:bg-stone-700" />
              Reserved
            </span>
          </div>

          <button
            onClick={() => setZoomLevel((z) => (z === 1 ? 1.25 : 1))}
            className="flex h-8 px-2.5 items-center justify-center rounded-md border border-gray-300 bg-white font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            title="Toggle Row Height"
          >
            {zoomLevel === 1 ? "🔍+" : "🔍-"}
          </button>
        </div>
      </div>

      {/* ── Main Schedule Grid ── */}
      <div className="relative overflow-x-auto overflow-y-auto max-h-[720px] select-none">
        <div
          className="min-w-full inline-block align-top"
          style={{ width: `${Math.max(1000, 100 + paginatedTeachers.length * 160)}px` }}
        >
          {/* Header Row: Teacher Names */}
          <div className="sticky top-0 z-30 flex border-b border-gray-200 bg-gray-100 shadow-sm dark:border-gray-800 dark:bg-gray-800">
            {/* Corner time header */}
            <div className="w-20 shrink-0 border-r border-gray-200 p-2 text-center text-xs font-semibold text-gray-500 bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
              Time
            </div>

            {/* Teacher Columns */}
            {paginatedTeachers.map((teacher) => {
              const sched = teacher.schedule?.[dayOfWeek];
              const isOff = sched?.is_off ?? false;

              return (
                <div
                  key={teacher.id}
                  className="flex-1 min-w-[150px] border-r border-gray-200 px-3 py-2.5 text-center dark:border-gray-700/60"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="text-sm">🗓️</span>
                    <Link
                      href={`/teachers/${teacher.id}`}
                      className="truncate text-xs font-bold text-teal-700 hover:text-teal-900 hover:underline dark:text-teal-400 dark:hover:text-teal-300 transition"
                      title={`View Teacher Profile: ${teacher.name}`}
                    >
                      {teacher.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkingHoursTeacherId(teacher.id);
                        setIsWorkingHoursOpen(true);
                      }}
                      className="text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 text-xs p-0.5 rounded transition cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                      title={`Edit Schedule for ${teacher.name}`}
                    >
                      ⚙️
                    </button>
                  </div>
                  {isOff ? (
                    <span className="mt-0.5 inline-block text-[10px] font-medium text-red-500 dark:text-red-400">
                      Off Duty ({dayOfWeek})
                    </span>
                  ) : (
                    <span className="mt-0.5 inline-block text-[10px] text-gray-500 dark:text-gray-400">
                      {sched?.start_time || "00:00"} – {sched?.end_time || "24:00"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Body Rows: Hours & Teacher Slots */}
          <div className="relative flex">
            {/* Left Column: Hours */}
            <div className="w-20 shrink-0 border-r border-gray-200 bg-gray-50/70 font-mono text-[11px] text-gray-500 select-none dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="border-b border-gray-200/80 px-2 py-1 text-right flex items-start justify-end dark:border-gray-800/80"
                  style={{ height: `${rowHeight}px` }}
                >
                  {formatHourLabel(hour)}
                </div>
              ))}
            </div>

            {/* Teacher Columns Grid */}
            {paginatedTeachers.map((teacher) => {
              const sched = teacher.schedule?.[dayOfWeek];
              const isOff = sched?.is_off ?? false;
              const firstMins = sched?.first_appt_minutes ?? 0;
              const lastMins = sched?.last_appt_minutes ?? 1440;

              const appts = dayAppointmentsByTeacher.get(Number(teacher.id)) || [];

              return (
                <div
                  key={teacher.id}
                  className="relative flex-1 min-w-[150px] border-r border-gray-200 dark:border-gray-800/60"
                  style={{ height: `${24 * rowHeight}px` }}
                >
                  {/* Background hours */}
                  {HOURS.map((hour) => {
                    const hourStartMins = hour * 60;
                    const hourEndMins = (hour + 1) * 60;

                    // Check if this hour is working or off
                    const isHourWorking =
                      !isOff &&
                      hourEndMins > firstMins &&
                      hourStartMins < lastMins;

                    return (
                      <div
                        key={hour}
                        onClick={(e) => {
                          if (isHourWorking) {
                            e.stopPropagation();
                            // Use viewport-relative mouse coordinates.
                            // This works correctly even when the grid has overflow-y-auto scroll.
                            const POPUP_W = 200;
                            const POPUP_H = 155;
                            const vw = window.innerWidth;
                            const vh = window.innerHeight;

                            // Prefer right of cursor, flip left if it overflows
                            let left = e.clientX + 8;
                            if (left + POPUP_W > vw - 8) left = e.clientX - POPUP_W - 8;
                            left = Math.max(8, left);

                            // Prefer below cursor, flip up if it overflows bottom
                            let top = e.clientY - 8;
                            if (top + POPUP_H > vh - 8) top = e.clientY - POPUP_H + 8;
                            top = Math.max(8, top);

                            const timeStr = `${String(hour).padStart(2, "0")}:00:00`;
                            setActiveMenu({
                              teacherId: teacher.id,
                              teacherName: teacher.name,
                              hour,
                              timeStr,
                              timeLabel: formatHourLabel(hour),
                              top,
                              left,
                            });
                          }
                        }}
                        style={{ height: `${rowHeight}px` }}
                        className={`border-b border-gray-200/80 transition-colors ${
                          isOff
                            ? "bg-gray-200/90 dark:bg-gray-800/90 cursor-not-allowed"
                            : isHourWorking
                            ? "bg-white hover:bg-sky-50/60 dark:bg-gray-900 dark:hover:bg-sky-950/20 cursor-pointer"
                            : "bg-gray-150 bg-gray-200/50 dark:bg-gray-800/60 cursor-not-allowed"
                        }`}
                        title={
                          isOff
                            ? `${teacher.name} has Day Off on ${dayOfWeek}`
                            : isHourWorking
                            ? `Click to book with ${teacher.name} at ${formatHourLabel(hour)}`
                            : `Outside ${teacher.name}'s working hours`
                        }
                      />
                    );
                  })}


                  {/* Render Booked Appointments / Reserved blocks */}
                  {appts.map((appt) => {
                    const startMins = parseTimeToMinutes(appt.start_time);
                    const endMins =
                      parseTimeToMinutes(appt.end_time) || startMins + 50;
                    const durationMins = Math.max(20, endMins - startMins);

                    const topPx = (startMins / 60) * rowHeight;
                    const heightPx = (durationMins / 60) * rowHeight;

                    const studentName = appt.student.name?.trim() || "";
                    const serviceName = appt.service.name?.trim() || "";
                    const isReserved =
                      !studentName ||
                      studentName === "" ||
                      serviceName === "0" ||
                      (appt.status?.description ?? "").toLowerCase().includes("reserved") ||
                      studentName.toLowerCase().includes("reserved");

                    const statusKey = (() => {
                      const t = (appt.status?.type ?? "").toLowerCase().trim();
                      const d = (appt.status?.description ?? "").toLowerCase().trim();
                      if (t === "5" || t === "cancelled" || d.includes("cancel")) return "cancelled";
                      if (t === "3" || t === "completed" || d.includes("complet")) return "completed";
                      return isReserved ? "reserved" : "booked";
                    })();

                    let cardClass = "bg-sky-500 border border-sky-600 dark:bg-sky-600 text-white";
                    if (statusKey === "cancelled") {
                      cardClass = "bg-red-100 border border-red-300 text-red-700 opacity-70 dark:bg-red-900/40 dark:border-red-700 dark:text-red-300 line-through";
                    } else if (statusKey === "reserved") {
                      cardClass = "bg-stone-300 border border-stone-400 text-stone-800 dark:bg-stone-700 dark:border-stone-600 dark:text-stone-200";
                    } else if (statusKey === "completed") {
                      cardClass = "bg-amber-500 border border-amber-600 text-white dark:bg-amber-600";
                    }

                    return (
                      <div
                        key={appt.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAppointment(appt);
                        }}
                        style={{
                          top: `${topPx}px`,
                          height: `${Math.max(26, heightPx - 2)}px`,
                        }}
                        className={`absolute inset-x-1 z-10 flex flex-col justify-between overflow-hidden rounded px-2 py-1 shadow-sm transition hover:brightness-105 cursor-pointer ${cardClass}`}
                        title={
                          statusKey === "cancelled"
                            ? `❌ Cancelled: ${studentName} (${appt.start_time?.slice(0, 5)} - ${appt.end_time?.slice(0, 5)})`
                            : statusKey === "reserved"
                            ? `Reserved: ${appt.start_time?.slice(0, 5)} - ${appt.end_time?.slice(0, 5)}`
                            : `${studentName} | ${serviceName || "Lesson"} (${appt.start_time?.slice(0, 5)} - ${appt.end_time?.slice(0, 5)})`
                        }
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold truncate">
                            {statusKey === "cancelled"
                              ? `❌ ${studentName || "Cancelled"}`
                              : statusKey === "reserved"
                              ? "🔒 Reserved"
                              : `ℹ️ ${studentName}`}
                          </span>
                          <span className="text-[9px] opacity-80 shrink-0">
                            {appt.start_time?.slice(0, 5)}
                          </span>
                        </div>

                        {heightPx > 36 && (
                          <div className="text-[10px] opacity-90 truncate font-medium">
                            {statusKey === "reserved"
                              ? `${appt.start_time?.slice(0, 5)} - ${appt.end_time?.slice(0, 5)}`
                              : statusKey === "cancelled"
                              ? "Cancelled"
                              : serviceName && serviceName !== "0"
                              ? serviceName
                              : "Arabic Lesson"}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Footer: Pagination & Teacher Count ── */}
      <div className="flex flex-wrap items-center justify-between border-t border-gray-200 px-4 py-2.5 bg-gray-50/70 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900/80 dark:text-gray-400">
        <div>
          Showing{" "}
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {filteredTeachers.length === 0
              ? 0
              : (currentPage - 1) * TEACHERS_PER_PAGE + 1}
            {" – "}
            {Math.min(currentPage * TEACHERS_PER_PAGE, filteredTeachers.length)}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {filteredTeachers.length}
          </span>{" "}
          Teachers
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="flex h-7 w-7 items-center justify-center rounded border border-gray-300 bg-white text-xs disabled:opacity-40 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
            >
              ‹
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                type="button"
                key={p}
                onClick={() => setPage(p)}
                className={`flex h-7 w-7 items-center justify-center rounded text-xs font-semibold ${
                  p === currentPage
                    ? "bg-teal-600 text-white"
                    : "border border-gray-300 bg-white hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="flex h-7 w-7 items-center justify-center rounded border border-gray-300 bg-white text-xs disabled:opacity-40 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
            >
              ›
            </button>
          </div>
        )}
      </div>

      {/* ── AP-style Context Menu Popup ── */}
      {activeMenu && (
        <>
          {/* Backdrop to dismiss */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setActiveMenu(null)}
          />
          {/* Popup */}
          <div
            style={{
              position: "fixed",
              top: `${activeMenu.top}px`,
              left: `${activeMenu.left}px`,
              zIndex: 50,
            }}
            className="min-w-[190px] rounded-lg border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800"
          >
            {/* Time label header */}
            <div className="rounded-t-lg bg-gray-700 px-3 py-1.5 text-xs font-bold text-white">
              {activeMenu.timeLabel.toUpperCase()}
            </div>

            {/* Menu Options — exactly like AppointmentPlus */}
            <div className="py-1">
              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  onBookSlot(activeMenu.teacherId, currentDate, activeMenu.timeStr);
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-gray-700 hover:bg-sky-50 hover:text-sky-700 dark:text-gray-200 dark:hover:bg-sky-900/30 dark:hover:text-sky-300 transition-colors"
              >
                <span className="text-sky-500">📅</span>
                Add Appointment
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  // Reserve = book with "Reserved" as student name
                  onBookSlot(activeMenu.teacherId, currentDate, activeMenu.timeStr);
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-gray-700 hover:bg-amber-50 hover:text-amber-700 dark:text-gray-200 dark:hover:bg-amber-900/30 dark:hover:text-amber-300 transition-colors"
              >
                <span className="text-amber-500">🔒</span>
                Add Reserve Time
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  onBookSlot(activeMenu.teacherId, currentDate, activeMenu.timeStr);
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-gray-700 hover:bg-green-50 hover:text-green-700 dark:text-gray-200 dark:hover:bg-green-900/30 dark:hover:text-green-300 transition-colors"
              >
                <span className="text-green-500">⚡</span>
                Quick Reserve
              </button>

              <button
                type="button"
                onClick={() => {
                  const tId = activeMenu.teacherId;
                  setActiveMenu(null);
                  setWorkingHoursTeacherId(tId);
                  setIsWorkingHoursOpen(true);
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-gray-700 hover:bg-teal-50 hover:text-teal-700 dark:text-gray-200 dark:hover:bg-teal-900/30 dark:hover:text-teal-300 transition-colors border-t border-gray-100 dark:border-gray-800"
              >
                <span className="text-teal-600">⏱️</span>
                Set Working Hours
              </button>
            </div>

            {/* Teacher & time info footer */}
            <div className="border-t border-gray-100 px-3 py-1.5 text-[10px] text-gray-400 dark:border-gray-700 dark:text-gray-500">
              {activeMenu.teacherName} · {formatDateDisplay(currentDate)}
            </div>
          </div>
        </>
      )}

      {/* Teacher Working Hours Modal */}
      <TeacherWorkingHoursModal
        isOpen={isWorkingHoursOpen}
        onClose={() => {
          setIsWorkingHoursOpen(false);
          setWorkingHoursTeacherId(null);
        }}
        teachers={teachers}
        initialTeacherId={workingHoursTeacherId}
        onTeacherUpdated={onTeacherUpdated}
      />
    </div>
  );
};

export default TeacherDailyTimeline;
