"use client";

/**
 * BookingModal — Side drawer wizard (AppointmentPlus style)
 *
 *  Step 1 → Select Student   (search existing or add new)
 *  Step 2 → Select Service & Duration
 *  Step 3 → Review & Confirm
 *
 *  Teacher + Date + Time are pre-filled from the slot click — NOT editable here.
 */

import type { BookingPayload, CalendarTeacher } from "@/types/calendar";
import React, { useState, useEffect, useRef } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  isOpen: boolean;
  onClose: () => void;
  teachers: CalendarTeacher[];
  initialTeacherId?: number | null;
  initialDate?: string;
  initialSlotTime?: string;
  onBookingSuccess: (newAppointment: any) => void;
}

type Step = 1 | 2 | 3;

interface StudentInfo {
  name: string;
  email: string;
  phone: string;
}

const SERVICES = [
  "Arabic Lesson",
  "Quran Recitation",
  "Islamic Studies",
  "General Consultation",
];

const DURATIONS = [
  { label: "30 min", value: 30 },
  { label: "45 min", value: 45 },
  { label: "60 min", value: 60 },
  { label: "90 min", value: 90 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Step indicator
// ─────────────────────────────────────────────────────────────────────────────

const StepDot: React.FC<{ n: number; current: Step; label: string }> = ({
  n,
  current,
  label,
}) => {
  const done = n < current;
  const active = n === current;
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`flex size-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
          done
            ? "bg-teal-500 text-white"
            : active
            ? "bg-teal-600 text-white ring-4 ring-teal-100 dark:ring-teal-900"
            : "bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
        }`}
      >
        {done ? "✓" : n}
      </div>
      <span
        className={`text-[10px] font-medium ${
          active
            ? "text-teal-700 dark:text-teal-400"
            : "text-gray-400 dark:text-gray-500"
        }`}
      >
        {label}
      </span>
    </div>
  );
};

const StepLine: React.FC<{ done: boolean }> = ({ done }) => (
  <div
    className={`mt-3.5 h-0.5 flex-1 transition-colors ${
      done ? "bg-teal-400" : "bg-gray-200 dark:bg-gray-700"
    }`}
  />
);

// ─────────────────────────────────────────────────────────────────────────────
// Format helpers
// ─────────────────────────────────────────────────────────────────────────────

function fmtTime(t: string): string {
  if (!t) return "";
  const [hStr, mStr] = t.split(":");
  const h = parseInt(hStr, 10);
  const m = mStr || "00";
  const ampm = h < 12 ? "am" : "pm";
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${h12}:${m} ${ampm}`;
}

function fmtDate(d: string): string {
  if (!d) return "";
  const [y, m, day] = d.split("-").map(Number);
  const dt = new Date(y, m - 1, day);
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export default function BookingModal({
  isOpen,
  onClose,
  teachers,
  initialTeacherId,
  initialDate,
  initialSlotTime,
  onBookingSuccess,
}: Props) {
  const [step, setStep] = useState<Step>(1);

  // Pre-filled from slot click — read-only
  const [teacherId] = useState<number | "">(
    initialTeacherId ?? (teachers[0]?.id || ""),
  );
  const [date] = useState<string>(
    initialDate || new Date().toISOString().split("T")[0],
  );
  const [startTime] = useState<string>(initialSlotTime || "");

  // Step 1: student
  const [studentSearch, setStudentSearch] = useState("");
  const [student, setStudent] = useState<StudentInfo>({ name: "", email: "", phone: "" });
  const [showNewForm, setShowNewForm] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Step 2: service + duration
  const [serviceName, setServiceName] = useState(SERVICES[0]);
  const [durationMinutes, setDurationMinutes] = useState(60);

  // Step 3: submit
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Resolve teacher name
  const teacherObj = teachers.find((t) => t.id === Number(teacherId));

  // ── Reset on open ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setFormError(null);
    setStudentSearch("");
    setStudent({ name: "", email: "", phone: "" });
    setShowNewForm(false);
    setServiceName(SERVICES[0]);
    setDurationMinutes(60);
    // Auto-focus search on open
    setTimeout(() => searchRef.current?.focus(), 100);
  }, [isOpen]);

  // ── Navigation ────────────────────────────────────────────────────────────

  const canGoStep2 = student.name.trim() !== "";
  const canGoStep3 = !!serviceName;

  const handleNext = () => {
    if (step === 1 && canGoStep2) setStep(2);
    else if (step === 2 && canGoStep3) { setFormError(null); setStep(3); }
  };

  const handleBack = () => {
    if (step === 1) onClose();
    else setStep((s) => (s - 1) as Step);
  };

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!teacherId || !date || !startTime || !student.name.trim()) {
      setFormError("Missing required fields.");
      return;
    }
    setSubmitting(true);
    setFormError(null);

    const payload: BookingPayload = {
      teacher_id: Number(teacherId),
      date,
      start_time: startTime.length === 5 ? `${startTime}:00` : startTime,
      student_name: student.name.trim(),
      student_email: student.email.trim(),
      student_phone: student.phone.trim() || undefined,
      service_name: serviceName,
      duration_minutes: durationMinutes,
    };

    try {
      const { bookAppointment } = await import("@/lib/calendarApi");
      const res = await bookAppointment(payload);
      if (res.success && res.data?.appointment) {
        onBookingSuccess(res.data.appointment);
        onClose();
      } else {
        setFormError(res.message || "Failed to book appointment.");
      }
    } catch (err: any) {
      setFormError(err?.message || "An error occurred while booking.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Side Drawer — slides in from the right */}
      <div
        role="dialog"
        aria-modal="true"
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-gray-200 bg-white shadow-2xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-5 py-4 dark:border-gray-800 dark:bg-gray-900/80">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">
              Step {step} of 3
            </p>
            <h3 className="mt-0.5 text-sm font-bold text-gray-900 dark:text-white">
              {step === 1
                ? "Create Appointment"
                : step === 2
                ? "Select Service"
                : "Review & Confirm"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/5 dark:hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* ── Appointment context badge (teacher + time — read-only) ─────── */}
        <div className="flex items-center gap-3 border-b border-gray-100 bg-teal-50 px-5 py-3 dark:border-gray-800 dark:bg-teal-950/30">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-500 text-sm font-bold text-white shadow-sm">
            {teacherObj?.name?.[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-teal-800 dark:text-teal-200">
              {teacherObj?.name ?? "Teacher"}
            </p>
            <p className="text-[11px] text-teal-600 dark:text-teal-400">
              {fmtDate(date)} &nbsp;·&nbsp; {fmtTime(startTime)}
            </p>
          </div>
          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-900/60 dark:text-teal-300">
            Selected
          </span>
        </div>

        {/* ── Step indicator ───────────────────────────────────────────────── */}
        <div className="flex items-start px-6 py-3 border-b border-gray-100 dark:border-gray-800">
          <StepDot n={1} current={step} label="Student" />
          <StepLine done={step > 1} />
          <StepDot n={2} current={step} label="Service" />
          <StepLine done={step > 2} />
          <StepDot n={3} current={step} label="Confirm" />
        </div>

        {/* ── Disclaimer (Step 1 only) ─────────────────────────────────────── */}
        {step === 1 && (
          <details className="mx-5 mt-3 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-600/30 dark:bg-amber-500/10 dark:text-amber-300">
            <summary className="font-medium select-none">
              If you needed to cancel a class, be sure…
            </summary>
            <p className="mt-1 text-amber-700 dark:text-amber-400">
              Cancel existing appointments before rescheduling to avoid double-booking.
            </p>
          </details>
        )}

        {/* ── Error ────────────────────────────────────────────────────────── */}
        {formError && (
          <div className="mx-5 mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
            {formError}
          </div>
        )}

        {/* ── Scrollable body ──────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-5 py-4">

          {/* ════════════ STEP 1 — Select Student ════════════ */}
          {step === 1 && (
            <div className="space-y-4">
              <label className="block text-sm font-bold text-gray-800 dark:text-white">
                Select Student
              </label>

              {/* Search */}
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400">
                  🔍
                </span>
                <input
                  ref={searchRef}
                  type="search"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search by name or email…"
                  className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                />
              </div>

              {/* No results placeholder */}
              {studentSearch.length >= 2 && !showNewForm && (
                <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-3 py-6 text-center text-xs text-gray-400 dark:border-gray-700 dark:bg-gray-800/50">
                  No existing students found for "{studentSearch}".
                </div>
              )}

              {/* Add New Student link */}
              {!showNewForm && (
                <button
                  type="button"
                  onClick={() => {
                    setShowNewForm(true);
                    setStudent((s) => ({ ...s, name: studentSearch }));
                    setTimeout(() => searchRef.current?.blur(), 50);
                  }}
                  className="flex items-center gap-2 text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
                    +
                  </span>
                  + Add New Student
                </button>
              )}

              {/* New student form */}
              {showNewForm && (
                <div className="space-y-2.5 rounded-xl border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-800/50 dark:bg-teal-900/10">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">
                    New Student
                  </p>
                  <input
                    type="text"
                    value={student.name}
                    onChange={(e) => setStudent((s) => ({ ...s, name: e.target.value }))}
                    placeholder="Full Name *"
                    autoFocus
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="email"
                    value={student.email}
                    onChange={(e) => setStudent((s) => ({ ...s, email: e.target.value }))}
                    placeholder="Email Address *"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="tel"
                    value={student.phone}
                    onChange={(e) => setStudent((s) => ({ ...s, phone: e.target.value }))}
                    placeholder="Phone (optional)"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewForm(false)}
                    className="text-[11px] text-gray-400 hover:text-gray-600"
                  >
                    ← Back to search
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ════════════ STEP 2 — Service & Duration ════════════ */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Service */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">
                  Service / Subject
                </label>
                <div className="flex flex-col gap-2">
                  {SERVICES.map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => setServiceName(svc)}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                        serviceName === svc
                          ? "border-teal-500 bg-teal-500 text-white shadow-sm"
                          : "border-gray-200 bg-gray-50 text-gray-700 hover:border-teal-300 hover:bg-teal-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                      }`}
                    >
                      <span className="text-base">
                        {svc === "Arabic Lesson"
                          ? "📖"
                          : svc === "Quran Recitation"
                          ? "🕌"
                          : svc === "Islamic Studies"
                          ? "☪️"
                          : "💬"}
                      </span>
                      {svc}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">
                  Duration
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setDurationMinutes(d.value)}
                      className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                        durationMinutes === d.value
                          ? "border-teal-500 bg-teal-500 text-white shadow-sm"
                          : "border-gray-200 bg-gray-50 text-gray-600 hover:border-teal-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ════════════ STEP 3 — Review & Confirm ════════════ */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Review the appointment details before confirming.
              </p>

              <dl className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-100 bg-gray-50 dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-800/50">
                {[
                  { label: "Student", value: student.name, icon: "👤" },
                  { label: "Email", value: student.email || "—", icon: "📧" },
                  { label: "Phone", value: student.phone || "—", icon: "📞" },
                  { label: "Teacher", value: teacherObj?.name || "—", icon: "👨‍🏫" },
                  { label: "Date", value: fmtDate(date), icon: "📅" },
                  { label: "Time", value: fmtTime(startTime), icon: "🕐" },
                  { label: "Duration", value: `${durationMinutes} mins`, icon: "⏱️" },
                  { label: "Service", value: serviceName, icon: "📖" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    <span className="text-sm">{row.icon}</span>
                    <dt className="w-20 shrink-0 text-xs text-gray-500 dark:text-gray-400">
                      {row.label}
                    </dt>
                    <dd className="flex-1 text-xs font-semibold text-gray-800 dark:text-gray-100 text-right">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                This creates the appointment in AppointmentPlus and syncs it to our system automatically.
              </p>
            </div>
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-5 py-4 dark:border-gray-800 dark:bg-gray-900/80">
          <button
            type="button"
            onClick={handleBack}
            className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 focus:outline-none dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            {step === 1 ? "Cancel" : "← Back"}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={step === 1 ? !canGoStep2 : !canGoStep3}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none disabled:opacity-40"
            >
              Next →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-6 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Booking…
                </>
              ) : (
                "✓ Confirm Booking"
              )}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
