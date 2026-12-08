"use client";

/**
 * BookingCalendar
 *
 * Unified booking calendar connected to GET /api/v1/calendar (Laravel).
 * - Teachers are loaded once on mount.
 * - Calendar data (appointments + slots) is re-fetched whenever the
 *   visible date range or selected teacher changes.
 * - Zero HTTP calls to AppointmentPlus at render time.
 */

import { useTheme } from "@/context/ThemeContext";
import { isRtl } from "@/i18n/languages";
import type { Locale } from "@/i18n/routing";
import { fetchCalendar, fetchTeachers } from "@/lib/calendarApi";
import type {
  CalendarAppointment,
  CalendarSlot,
  CalendarTeacher,
} from "@/types/calendar";
import type {
  DayCellInfo,
  DayHeaderInfo,
  DayLaneInfo,
  DatesSetInfo,
  EventClickInfo,
  EventDisplayInfo,
  ToolbarSectionInfo,
} from "@fullcalendar/react";
import FullCalendar, { CalendarRef } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import multiMonthPlugin from "@fullcalendar/react/multimonth";
import themePlugin from "@fullcalendar/react/themes/classic";
import timeGridPlugin from "@fullcalendar/react/timegrid";

import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import { useLocale } from "next-intl";
import React, { useCallback, useEffect, useRef, useState } from "react";
import CalendarViewSelect from "./CalendarViewSelect";
import SlotBadge from "./SlotBadge";
import TeacherSelector from "./TeacherSelector";
import BookingModal from "./BookingModal";
import TeacherDailyTimeline from "./TeacherDailyTimeline";
import { BookmarkIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDateStr(d: Date): string {
  return d.toISOString().split("T")[0];
}

function appointmentToEvent(a: CalendarAppointment) {
  const start = a.date
    ? a.start_time
      ? `${a.date}T${a.start_time}`
      : a.date
    : undefined;
  const end = a.date
    ? a.end_time
      ? `${a.date}T${a.end_time}`
      : undefined
    : undefined;

  return {
    id: `appt-${a.id}`,
    title: a.student.name || a.student.first_name || "Appointment",
    start,
    end,
    extendedProps: {
      type: "appointment",
      appointment: a,
    },
  };
}

// ---------------------------------------------------------------------------
// Status badge colour helper
// ---------------------------------------------------------------------------

/** Normalise an AP status_type (numeric string or label) to a canonical key. */
function resolveStatusKey(statusType: string | null | undefined, statusDesc: string | null | undefined): string {
  const t = (statusType ?? "").toLowerCase().trim();
  const d = (statusDesc ?? "").toLowerCase().trim();
  // AP sends: 3 = completed, 5 = cancelled; also accepts label strings
  if (t === "5" || t === "cancelled" || d.includes("cancel")) return "cancelled";
  if (t === "3" || t === "completed" || d.includes("complet")) return "completed";
  if (t === "reserved" || d.includes("reserved")) return "reserved";
  return "booked";
}

function statusColor(statusType: string | null, statusDesc?: string | null): string {
  switch (resolveStatusKey(statusType, statusDesc)) {
    case "cancelled":
      return "bg-error-100 text-error-700 dark:bg-error-500/15 dark:text-error-400";
    case "completed":
      return "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400";
    case "reserved":
      return "bg-stone-100 text-stone-600 dark:bg-stone-800/60 dark:text-stone-300";
    default:
      return "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400";
  }
}

// ---------------------------------------------------------------------------
// Appointment detail popover (shown in a modal-like panel)
// ---------------------------------------------------------------------------

interface AppointmentDetailProps {
  appointment: CalendarAppointment;
  onClose: () => void;
}

const AppointmentDetail: React.FC<AppointmentDetailProps> = ({
  appointment: a,
  onClose,
}) => (
  <div className="fixed inset-0 z-99999 flex items-end justify-center sm:items-center">
    {/* Backdrop */}
    <div
      className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
      onClick={onClose}
    />

    {/* Panel */}
    <div className="relative z-10 w-full max-w-md rounded-t-2xl border border-gray-200 bg-white p-5 shadow-theme-xl sm:rounded-2xl dark:border-gray-800 dark:bg-gray-900">
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">
            Appointment
          </p>
          <h3 className="mt-0.5 text-base font-semibold text-gray-900 dark:text-white">
            {a.student.name || "—"}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="flex size-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-white"
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      {/* Details grid */}
      <dl className="space-y-2 text-sm">
        {[
          { label: "Date", value: a.date },
          {
            label: "Time",
            value:
              a.start_time && a.end_time
                ? `${a.start_time.slice(0, 5)} – ${a.end_time.slice(0, 5)}`
                : a.start_time?.slice(0, 5),
          },
          { label: "Service", value: a.service.name },
          { label: "Teacher", value: a.teacher.name },
          { label: "Email", value: a.student.email },
        ]
          .filter((r) => r.value)
          .map((row) => (
            <div key={row.label} className="flex gap-2">
              <dt className="w-20 shrink-0 text-gray-500 dark:text-gray-400">
                {row.label}
              </dt>
              <dd className="text-gray-800 dark:text-gray-200">{row.value}</dd>
            </div>
          ))}

        {/* Status */}
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-gray-500 dark:text-gray-400">
            Status
          </dt>
          <dd>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(a.status.type, a.status.description)}`}
            >
              {a.status.description ?? a.status.type ?? "—"}
            </span>
          </dd>
        </div>
      </dl>
    </div>
  </div>
);

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

const BookingCalendar: React.FC = () => {
  const locale = useLocale();
  const isRtlLayout = isRtl(locale as Locale);
  const { theme } = useTheme();

  // ── State ────────────────────────────────────────────────────────────────

  const [teachers, setTeachers] = useState<CalendarTeacher[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(
    null,
  );

  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [slots, setSlots] = useState<CalendarSlot[]>([]);

  const [currentView, setCurrentView] = useState("dayGridMonth");
  const [visibleStart, setVisibleStart] = useState("");
  const [visibleEnd, setVisibleEnd] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] =
    useState<CalendarAppointment | null>(null);

  // ── View Mode & Daily Date ──────────────────────────────────────────────
  const [viewMode, setViewMode] = useState<"teacherDaily" | "fullCalendar">("teacherDaily");
  const [dailyDate, setDailyDate] = useState<string>(() => new Date().toISOString().split("T")[0]);

  // ── Booking Modal State ──────────────────────────────────────────────────
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState<string | undefined>(undefined);
  const [bookingSlotTime, setBookingSlotTime] = useState<string | undefined>(undefined);
  const [bookingTeacherId, setBookingTeacherId] = useState<number | null>(null);

  const [portalNode, setPortalNode] = useState<Element | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const calendarRef = useRef<CalendarRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // ── Load teachers once ───────────────────────────────────────────────────

  useEffect(() => {
    fetchTeachers()
      .then((res) => {
        if (res.success) setTeachers(res.data);
      })
      .catch(() => {
        /* teachers are optional for initial render */
      });
  }, []);

  // ── Load calendar data when range or teacher changes ────────────────────

  const loadCalendarData = useCallback(
    async (start: string, end: string, teacherId: number | null, refresh?: boolean) => {
      if (!start || !end) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetchCalendar(start, end, teacherId, refresh);
        if (res.success) {
          setAppointments(res.data.appointments);
          setSlots(res.data.available_slots);
        } else {
          setError("Failed to load calendar data.");
        }
      } catch {
        setError("Could not reach the calendar API. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (visibleStart && visibleEnd) {
      loadCalendarData(visibleStart, visibleEnd, selectedTeacherId);
    }
  }, [visibleStart, visibleEnd, selectedTeacherId, loadCalendarData]);

  useEffect(() => {
    if (viewMode === "teacherDaily" && dailyDate) {
      const [y, m] = dailyDate.split("-").map(Number);
      const start = `${y}-${String(m).padStart(2, "0")}-01`;
      const lastDay = new Date(y, m, 0).getDate();
      const end = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      loadCalendarData(start, end, selectedTeacherId);
    }
  }, [viewMode, dailyDate, selectedTeacherId, loadCalendarData]);

  // ── Responsive ──────────────────────────────────────────────────────────

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // ── Portal for CalendarViewSelect ────────────────────────────────────────

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const el = containerRef.current?.querySelector(
        ".ta-toolbar-section:last-child",
      );
      if (el) setPortalNode(el);
    });
    return () => cancelAnimationFrame(frame);
  }, [isRtlLayout]);

  // ── Event handlers ───────────────────────────────────────────────────────

  const handleViewChange = (viewKey: string) => {
    setCurrentView(viewKey);
    calendarRef.current?.getApi()?.changeView(viewKey);
  };

  const handleDatesSet = (arg: DatesSetInfo) => {
    setCurrentView(arg.view.type);
    const start = toDateStr(arg.start);
    const end = toDateStr(new Date(arg.end.getTime() - 86400000)); // inclusive
    setVisibleStart(start);
    setVisibleEnd(end);
    requestAnimationFrame(() => {
      const el = containerRef.current?.querySelector(
        ".ta-toolbar-section:last-child",
      );
      if (el) setPortalNode(el);
    });
  };

  const handleEventClick = (clickInfo: EventClickInfo) => {
    const appt: CalendarAppointment | undefined =
      clickInfo.event.extendedProps?.appointment;
    if (appt) {
      setSelectedAppointment(appt);
    }
  };

  const handleOpenBooking = (
    date?: string,
    slotTime?: string,
    teacherId?: number | null,
  ) => {
    setBookingDate(date);
    setBookingSlotTime(slotTime);
    setBookingTeacherId(teacherId ?? selectedTeacherId);
    setIsBookingOpen(true);
  };

  const handleBookingSuccess = (newAppt: any) => {
    // Add newly booked appointment to calendar state
    const created: CalendarAppointment = {
      id: newAppt.id,
      appointment_plus_id: newAppt.appointment_plus_id,
      global_id: null,
      teacher: {
        id: newAppt.teacher.id,
        employee_id: null,
        name: newAppt.teacher.name,
      },
      student: {
        customer_id: null,
        name: newAppt.student.name,
        first_name: null,
        middle_name: null,
        last_name: null,
        email: newAppt.student.email,
      },
      service: {
        id: null,
        name: "Arabic Lesson",
      },
      date: newAppt.date,
      start_time: newAppt.start_time,
      end_time: newAppt.end_time,
      status: {
        id: null,
        type: "CONFIRMED",
        description: "Booked",
      },
      recurrence_id: null,
      timezone: {
        name: null,
        utc_offset: null,
        abbreviation: null,
      },
    };

    setAppointments((prev) => [...prev, created]);

    // Remove booked slot from slots list
    if (newAppt.start_time && newAppt.date) {
      setSlots((prev) =>
        prev.filter(
          (s) =>
            !(
              s.date === newAppt.date &&
              s.teacher_id === newAppt.teacher.id &&
              s.start_time?.slice(0, 5) === newAppt.start_time.slice(0, 5)
            ),
        ),
      );
    }

    setSuccessMessage(
      `Appointment successfully booked for ${newAppt.student.name} on ${newAppt.date} at ${newAppt.start_time?.slice(0, 5)} via AppointmentPlus!`,
    );
    setTimeout(() => setSuccessMessage(null), 6000);
  };

  // ── FullCalendar events array ────────────────────────────────────────────

  const fcEvents = appointments.map(appointmentToEvent);

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      {/* Top Header: View Switcher + Action buttons */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {/* View Switcher Tabs */}
        <div className="inline-flex items-center rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-800">
          <button
            type="button"
            onClick={() => setViewMode("teacherDaily")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${viewMode === "teacherDaily"
                ? "bg-white text-teal-700 shadow-sm dark:bg-gray-700 dark:text-teal-400"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
          >
            <span></span>AP View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("fullCalendar")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${viewMode === "fullCalendar"
                ? "bg-white text-teal-700 shadow-sm dark:bg-gray-700 dark:text-teal-400"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
          >
            <span></span> FullCalendar
          </button>
        </div>

        {/* Right Action buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
        </div>
      </div>

      {/* Teacher selector pills ONLY in fullCalendar view if user wants to filter */}
      {viewMode === "fullCalendar" && (
        <div className="mb-4">
          <TeacherSelector
            teachers={teachers}
            selectedId={selectedTeacherId}
            onChange={setSelectedTeacherId}
            loading={loading}
          />
        </div>
      )}

      {/* Success banner */}
      {successMessage && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-300">
          <span>✓ {successMessage}</span>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-xs text-success-700 hover:opacity-75"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="mb-4 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
          {error}
        </div>
      )}

      {viewMode === "teacherDaily" ? (
        <TeacherDailyTimeline
          currentDate={dailyDate}
          onDateChange={setDailyDate}
          teachers={teachers}
          appointments={appointments}
          onBookSlot={(teacherId, date, time) => handleOpenBooking(date, time, teacherId)}
          onSelectAppointment={setSelectedAppointment}
          onTeacherUpdated={(updatedTeacher) => {
            setTeachers((prev) =>
              prev.map((t) => (t.id === updatedTeacher.id ? updatedTeacher : t))
            );
          }}
          loading={loading}
        />
      ) : (
        /* Calendar */
        <div
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]"
          data-color-scheme={theme}
        >
          <div
            className={`custom-calendar relative ${currentView === "multiMonthYear" ? "fc-multimonth" : ""}`}
            data-color-scheme={theme}
            ref={containerRef}
          >
            <FullCalendar
              key={isRtlLayout ? "rtl" : "ltr"}
              ref={calendarRef}
              className="gap-0!"
              plugins={[
                themePlugin,
                dayGridPlugin,
                timeGridPlugin,
                interactionPlugin,
                multiMonthPlugin,
              ]}
              initialView="dayGridMonth"
              direction={isRtlLayout ? "rtl" : "ltr"}
              /* ── Toolbar ─────────────────────────────────────── */
              headerToolbar={{
                start: "prev,next",
                center: "title",
                end: "",
              }}
              headerToolbarClass="sticky top-0! z-20! bg-white dark:bg-gray-900 flex-wrap! flex-row! items-center justify-between gap-3 sm:gap-4 [padding-inline:16px]! sm:[padding-inline:24px]! pt-4 sm:pt-6 pb-3 sm:pb-4"
              toolbarTitleClass="text-base! sm:text-lg! font-semibold! text-gray-800 dark:text-white/90"
              toolbarSectionClass={(info: ToolbarSectionInfo) => {
                if (info.name === "start")
                  return "ta-toolbar-section ta-toolbar-start order-2 flex w-full items-center justify-between sm:order-1 sm:w-auto sm:justify-start gap-2";
                if (info.name === "center")
                  return "ta-toolbar-section ta-toolbar-center order-1 flex items-center justify-start sm:order-2 sm:justify-center";
                if (info.name === "end")
                  return "ta-toolbar-section ta-toolbar-end order-1 flex items-center justify-end sm:order-3 sm:justify-end";
                return "ta-toolbar-section";
              }}
              buttonGroupClass="gap-2"
              buttons={{
                prev: {
                  iconContent: () => (
                    <ChevronLeftIcon className="size-5 bg-transparent text-gray-700 sm:size-6 rtl:rotate-180 dark:text-gray-400" />
                  ),
                  className:
                    "flex size-9! sm:size-10! p-0! items-center justify-center! rounded-lg! border! bg-transparent! border-gray-200! text-gray-700 hover:border-gray-200 hover:bg-gray-50! focus:shadow-none active:border-gray-200! active:bg-transparent! active:shadow-none! dark:border-gray-800! dark:text-gray-400 dark:hover:border-gray-800 dark:hover:bg-gray-900! dark:active:border-gray-800!",
                },
                next: {
                  iconContent: () => (
                    <ChevronRightIcon className="size-5 bg-transparent text-gray-700 sm:size-6 rtl:rotate-180 dark:text-gray-400" />
                  ),
                  className:
                    "flex size-9! sm:size-10! p-0! items-center justify-center! rounded-lg! border! bg-transparent! border-gray-200! text-gray-700 hover:border-gray-200 hover:bg-gray-50! focus:shadow-none active:border-gray-200! active:bg-transparent! active:shadow-none! dark:border-gray-800! dark:text-gray-400 dark:hover:border-gray-800 dark:hover:bg-gray-900! dark:active:border-gray-800!",
                },
              }}
              /* ── Views ───────────────────────────────────────── */
              views={{
                dayGridMonth: {
                  dayMaxEvents: isMobile ? 0 : 3,
                  dayHeaderAlign: (data: { inPopover: boolean }) =>
                    data.inPopover ? "start" : "center",
                  dayHeaderClass: (data: DayHeaderInfo) =>
                    data.inPopover
                      ? "relative! border-b! border-gray-200! bg-gray-50/70! px-4! py-3! text-start! dark:border-gray-800! dark:bg-gray-800/50!"
                      : "border-x-0! border-t border-gray-200! bg-gray-50 dark:border-gray-800! dark:bg-gray-900",
                  dayHeaderInnerClass: (data: DayHeaderInfo) =>
                    data.inPopover
                      ? "text-sm! font-semibold! text-gray-800! dark:text-white/90!"
                      : "px-1! py-2! sm:px-3! sm:py-3! md:px-5! md:py-4! text-xs! sm:text-sm! font-medium! text-gray-400 uppercase",
                  dayCellClass: (data: DayCellInfo) => {
                    if (data.inPopover) return "bg-transparent! p-3!";
                    return `bg-transparent! p-1! sm:p-2! ${data.isToday ? "bg-gray-100! dark:bg-gray-800/40!" : ""}`;
                  },
                  dayCellTopInnerClass:
                    "text-xs! sm:text-sm! text-gray-700 dark:text-gray-300",
                  dayCellInnerClass: (data: DayCellInfo) => {
                    if (data.inPopover)
                      return "flex custom-scrollbar max-h-60 flex-col gap-1.5 overflow-y-auto";
                    if (isMobile) return "h-0 max-h-0 overflow-hidden invisible";
                    return data.isToday ? "rounded-sm!" : "";
                  },
                  rowMoreLinkClass: isMobile
                    ? "absolute! -top-1! -start-0.5! z-10! border-0! bg-transparent! p-0!"
                    : "",
                  rowMoreLinkInnerClass: isMobile ? "overflow-visible!" : "",
                  moreLinkClass:
                    "border-0! bg-transparent! p-0! hover:bg-transparent! focus:outline-none",
                  moreLinkContent: isMobile
                    ? () => (
                      <span>
                        <BookmarkIcon className="size-4.5 text-brand-500 sm:size-5.5" />
                      </span>
                    )
                    : undefined,
                },
                timeGridWeek: {
                  slotDuration: "01:00:00",
                  slotMinHeight: 56,
                  allDaySlot: true,
                  dayHeaderContent: (arg: DayHeaderInfo) => {
                    const weekday = new Intl.DateTimeFormat(locale, {
                      weekday: "short",
                    })
                      .format(arg.date)
                      .toUpperCase();
                    const day = new Intl.DateTimeFormat(locale, {
                      day: "numeric",
                    }).format(arg.date);
                    return `${weekday} - ${day}`;
                  },
                  dayHeaderClass: (data: DayHeaderInfo) =>
                    `border-0! bg-gray-50! dark:bg-gray-900! ${data.isToday ? "bg-gray-100/70! dark:bg-gray-800/60!" : ""}`,
                  dayHeaderInnerClass: (data: DayHeaderInfo) =>
                    `px-1.5! sm:px-3! py-2.5! sm:py-3.5! text-center! text-[11px]! sm:text-xs! font-medium! text-gray-500! uppercase! dark:text-gray-400! ${data.isToday ? "font-semibold! text-brand-500! dark:text-brand-400!" : ""}`,
                  slotHeaderDividerClass:
                    "border-e! border-s-0! border-y-0! border-gray-200! dark:border-gray-800!",
                  slotHeaderClass:
                    "px-1.5! sm:px-3! py-1.5! sm:py-2! text-start! text-[11px]! sm:text-xs! font-medium! text-gray-400! dark:text-gray-500!",
                  slotLaneClass: "border-gray-100! dark:border-gray-800/60!",
                  dayLaneClass: (data: DayLaneInfo) =>
                    `border-gray-200! dark:border-gray-800! ${data.isToday ? "bg-brand-50/15! dark:bg-brand-500/[0.03]!" : ""}`,
                  allDayDividerClass:
                    "border-b! border-t-0! border-x-0! border-gray-200! p-0! bg-transparent! dark:border-gray-800!",
                  allDayHeaderClass:
                    "border-0! bg-gray-50! text-[11px]! sm:text-xs! font-medium! text-gray-500! dark:border-0! dark:bg-gray-900! dark:text-gray-400!",
                },
                timeGridDay: {
                  slotDuration: "00:30:00",
                  slotMinHeight: 48,
                  allDaySlot: true,
                  dayHeaderContent: (arg: DayHeaderInfo) => {
                    const weekday = new Intl.DateTimeFormat(locale, {
                      weekday: "short",
                    })
                      .format(arg.date)
                      .toUpperCase();
                    const day = new Intl.DateTimeFormat(locale, {
                      day: "numeric",
                    }).format(arg.date);
                    return `${weekday} - ${day}`;
                  },
                  dayHeaderClass: (data: DayHeaderInfo) =>
                    `border-0! bg-gray-50! dark:bg-gray-900! ${data.isToday ? "bg-gray-100/70! dark:bg-gray-800/60!" : ""}`,
                  dayHeaderInnerClass: (data: DayHeaderInfo) =>
                    `px-2! sm:px-4! py-2.5! sm:py-3.5! text-center! text-xs! font-medium! text-gray-500! uppercase! dark:text-gray-400! ${data.isToday ? "font-semibold! text-brand-500! dark:text-brand-400!" : ""}`,
                  slotHeaderDividerClass:
                    "border-e! border-s-0! border-y-0! border-gray-200! dark:border-gray-800!",
                  slotHeaderClass:
                    "px-2! sm:px-3! py-1.5! sm:py-2! text-start! text-[11px]! sm:text-xs! font-medium! text-gray-400! dark:text-gray-500!",
                  slotLaneClass: "border-gray-100! dark:border-gray-800/60!",
                  dayLaneClass: (data: DayLaneInfo) =>
                    `border-gray-200! dark:border-gray-800! ${data.isToday ? "bg-brand-50/15! dark:bg-brand-500/[0.03]!" : ""}`,
                  allDayDividerClass:
                    "border-b! border-t-0! border-x-0! border-gray-200! p-0! bg-transparent! dark:border-gray-800!",
                  allDayHeaderClass:
                    "border-0! bg-gray-50! text-xs! font-medium! text-gray-500! dark:border-0! dark:bg-gray-900! dark:text-gray-400!",
                },
              }}
              /* ── Body ────────────────────────────────────────── */
              height="auto"
              borderless={true}
              viewClass="border-t! border-b-0! border-x-0! border-gray-200! bg-transparent! dark:border-gray-800! dark:bg-transparent!"
              tableHeaderClass="border-0! bg-gray-50! dark:bg-gray-900!"
              dayHeaderDividerClass="border-b! border-t-0! border-x-0! border-gray-200! p-0! bg-transparent! dark:border-gray-800!"
              slotMinHeight={56}
              slotHeaderDividerClass="border-e! border-s-0! border-y-0! border-gray-200! dark:border-gray-800!"
              allDayDividerClass="border-b! border-t-0! border-x-0! border-gray-200! p-0! bg-transparent! dark:border-gray-800!"
              eventClass="focus:shadow-none"
              nowIndicator={false}
              columnEventClass="bg-transparent! border-0! p-1! shadow-none! hover:shadow-none! focus:outline-none"
              columnEventInnerClass="p-0! border-0! bg-transparent! h-full"
              tableHeaderSticky={true}
              tableClass="overflow-hidden bg-transparent!"
              rowEventClass="bg-transparent! border-0! px-1! py-0.5! shadow-none! hover:shadow-none! focus:outline-none"
              rowEventInnerClass="p-0! border-0! bg-transparent!"
              popoverFormat={{ month: "short", day: "numeric", year: "numeric" }}
              popoverClass="z-99999! w-72 max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-lg dark:border-gray-800 dark:bg-gray-900"
              /* ── Data / interactions ──────────────────────────── */
              events={fcEvents}
              datesSet={handleDatesSet}
              eventClick={handleEventClick}
              selectable={true}
              dateClick={(arg: any) => handleOpenBooking(toDateStr(arg.date))}
              /* ── Custom event renderer ───────────────────────── */
              eventContent={(info: EventDisplayInfo) => {
                const appt: CalendarAppointment | undefined =
                  info.event.extendedProps?.appointment;
                if (!appt) return null;
                return (
                  <div
                    className={`truncate rounded px-1.5 py-0.5 text-[11px] font-medium leading-tight ${statusColor(appt.status.type, appt.status.description)}`}
                  >
                    {info.event.title}
                    {appt.start_time && (
                      <span className="ms-1 opacity-70">
                        {appt.start_time.slice(0, 5)}
                      </span>
                    )}
                  </div>
                );
              }}
              /* ── Day cell footer (slot badges) ───────────────── */
              dayCellTopContent={(arg: DayCellInfo) => {
                const dateStr = toDateStr(arg.date);
                const slotCount = slots.filter((s) => {
                  if (s.date !== dateStr) return false;
                  if (
                    selectedTeacherId != null &&
                    s.teacher_id !== selectedTeacherId
                  )
                    return false;
                  return true;
                }).length;
                return (
                  <div className="flex w-full flex-col items-end gap-0.5">
                    <span className="text-xs text-gray-700 dark:text-gray-300">
                      {arg.dayNumberText}
                    </span>
                    {slotCount > 0 && (
                      <SlotBadge
                        slots={slots}
                        date={dateStr}
                        teacherId={selectedTeacherId}
                        onClick={() => handleOpenBooking(dateStr, undefined, selectedTeacherId)}
                      />
                    )}
                  </div>
                );
              }}
            />

            <CalendarViewSelect
              currentView={currentView}
              onViewChange={handleViewChange}
              portalNode={portalNode}
            />
          </div>
        </div>
      )}

      {/* Appointment detail panel */}
      {selectedAppointment && (
        <AppointmentDetail
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
        />
      )}

      {/* Booking Modal — fetches live slots from AP automatically */}
      <BookingModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        teachers={teachers}
        initialDate={bookingDate}
        initialSlotTime={bookingSlotTime}
        initialTeacherId={bookingTeacherId}
        onBookingSuccess={handleBookingSuccess}
      />
    </>
  );
};

export default BookingCalendar;
