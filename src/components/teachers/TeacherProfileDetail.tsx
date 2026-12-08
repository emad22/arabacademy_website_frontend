"use client";

import React, { useState, useEffect } from "react";
import { Link } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import type { CalendarTeacher, TeacherDaySchedule } from "@/types/calendar";
import {
  fetchTeacher,
  updateTeacherProfile,
  updateTeacherWorkingHours,
} from "@/lib/calendarApi";

const DAYS_OF_WEEK = [
  { key: "Monday", en: "Monday", ar: "Monday" },
  { key: "Tuesday", en: "Tuesday", ar: "Tuesday" },
  { key: "Wednesday", en: "Wednesday", ar: "Wednesday" },
  { key: "Thursday", en: "Thursday", ar: "Thursday" },
  { key: "Friday", en: "Friday", ar: "Friday" },
  { key: "Saturday", en: "Saturday", ar: "Saturday" },
  { key: "Sunday", en: "Sunday", ar: "Sunday" },
];

const TIME_OPTIONS: string[] = [];
for (let h = 0; h < 24; h++) {
  const hh = String(h).padStart(2, "0");
  TIME_OPTIONS.push(`${hh}:00`);
  TIME_OPTIONS.push(`${hh}:30`);
}
TIME_OPTIONS.push("24:00");

interface Props {
  teacherId: string | number;
}

type TabType =
  | "profile"
  | "schedule"
  | "exceptions"
  | "courses"
  | "daysOff"
  | "appointments";

export default function TeacherProfileDetail({ teacherId }: Props) {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabType) || "profile";

  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [teacher, setTeacher] = useState<CalendarTeacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Profile Form state
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [screenName, setScreenName] = useState("");
  const [email, setEmail] = useState("");
  const [cellPhone, setCellPhone] = useState("");
  const [workPhone, setWorkPhone] = useState("");
  const [status, setStatus] = useState("Active");
  const [bio, setBio] = useState("");
  const [notes, setNotes] = useState("");
  const [showOptional, setShowOptional] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Schedule state
  const [scheduleState, setScheduleState] = useState<
    Record<string, { is_off: boolean; start_time: string; end_time: string }>
  >({});
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Load teacher details
  const loadTeacher = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchTeacher(teacherId);
      if (res.success && res.data) {
        const t = res.data;
        setTeacher(t);
        setFirstName(t.first_name || "");
        setMiddleName(t.middle_name || "");
        setLastName(t.last_name || "");
        setScreenName(t.screen_name || t.name || "");
        setEmail(t.email || "");
        setCellPhone(t.cell_phone || t.phone || "");
        setWorkPhone(t.work_phone || "");
        setStatus(t.status || "Active");
        setBio(t.bio || "");
        setNotes(t.notes || "");

        // Set schedule
        const schedMap: Record<
          string,
          { is_off: boolean; start_time: string; end_time: string }
        > = {};
        for (const d of DAYS_OF_WEEK) {
          const s = t.schedule?.[d.key];
          schedMap[d.key] = {
            is_off: s?.is_off ?? false,
            start_time: s?.start_time || "09:00",
            end_time: s?.end_time || "17:00",
          };
        }
        setScheduleState(schedMap);
      }
    } catch (e: any) {
      setError(e.message || "Failed to load teacher information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeacher();
  }, [teacherId]);

  // Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await updateTeacherProfile(teacherId, {
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        screen_name: screenName,
        email,
        cell_phone: cellPhone,
        work_phone: workPhone,
        status,
        bio,
        notes,
      });

      if (res.success) {
        setSuccess("Teacher profile updated successfully!");
        setTeacher(res.data);
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (e: any) {
      setError(e.message || "Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  // Schedule Save
  const handleSaveSchedule = async () => {
    setSavingSchedule(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await updateTeacherWorkingHours(Number(teacherId), scheduleState);
      if (res.success) {
        setSuccess("Working hours and schedule saved successfully!");
        setTeacher(res.data);
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (e: any) {
      setError(e.message || "Failed to save schedule.");
    } finally {
      setSavingSchedule(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
        <p className="mt-3 text-xs font-semibold text-gray-500">Loading teacher data...</p>
      </div>
    );
  }

  if (!teacher && error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
        <p className="text-sm font-bold">⚠️ {error}</p>
        <Link
          href="/teachers"
          className="mt-3 inline-block rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
        >
          ← Back to Teachers List
        </Link>
      </div>
    );
  }

  const teacherDisplayName =
    teacher?.screen_name || teacher?.name || `${firstName} ${lastName}`;

  return (
    <div className="space-y-4">
      {/* Top Breadcrumb & Back Link */}
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-1.5 font-medium">
          <Link href="/teachers" className="text-teal-600 hover:underline dark:text-teal-400">
            Teachers
          </Link>
          <span>&gt;</span>
          <span className="text-gray-800 dark:text-gray-200 font-semibold">
            {teacherDisplayName}
          </span>
        </div>

        <Link
          href="/calendar"
          className="inline-flex items-center gap-1 text-teal-600 hover:text-teal-700 dark:text-teal-400 font-semibold"
        >
          <span>📅</span> Open in Calendar Schedule
        </Link>
      </div>

      {/* Feedback Messages */}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          ✓ {success}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          ⚠️ {error}
        </div>
      )}

      {/* Main DaySmart / AppointmentPlus Layout Container */}
      <div className="flex flex-col md:flex-row gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 min-h-[600px]">
        {/* Left Sub-Sidebar (Matching User's Screenshot) */}
        <div className="w-full md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-gray-200 pr-0 md:pr-4 dark:border-gray-800">
          <div className="mb-4">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-teal-800 dark:text-teal-400">
              {teacherDisplayName}
            </h4>
            <div className="text-[10px] text-gray-400 font-mono">
              ID: {teacher?.appointment_plus_employee_id || teacher?.id}
            </div>
          </div>

          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeTab === "profile"
                  ? "bg-teal-50 text-teal-800 border-l-4 border-teal-600 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-400"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
              }`}
            >
              <span>Profile Information</span>
              <span className="text-xs">👤</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("schedule")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeTab === "schedule"
                  ? "bg-teal-50 text-teal-800 border-l-4 border-teal-600 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-400"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
              }`}
            >
              <span>Schedule & Working Hours</span>
              <span className="text-xs">⏱️</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("daysOff")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeTab === "daysOff"
                  ? "bg-teal-50 text-teal-800 border-l-4 border-teal-600 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-400"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
              }`}
            >
              <span>Days Off</span>
              <span className="text-xs">🏖️</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("courses")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeTab === "courses"
                  ? "bg-teal-50 text-teal-800 border-l-4 border-teal-600 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-400"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
              }`}
            >
              <span>Courses Offered</span>
              <span className="text-xs">📚</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("appointments")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeTab === "appointments"
                  ? "bg-teal-50 text-teal-800 border-l-4 border-teal-600 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-400"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
              }`}
            >
              <span>Appointments</span>
              <span className="text-xs">🗓️</span>
            </button>
          </nav>
        </div>

        {/* Right Main Content Panel */}
        <div className="flex-1 max-w-3xl">
          {/* TAB 1: Profile Information */}
          {activeTab === "profile" && (
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
                Teachers Information
              </h2>

              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
                    General Information
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Middle Name
                      </label>
                      <input
                        type="text"
                        value={middleName}
                        onChange={(e) => setMiddleName(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        <span>Screen Name*</span>
                        <span className="text-gray-400" title="The display name shown on appointments and calendar">
                          ℹ️
                        </span>
                      </label>
                      <input
                        type="text"
                        required
                        value={screenName}
                        onChange={(e) => setScreenName(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={cellPhone}
                        onChange={(e) => setCellPhone(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>
                  </div>
                </div>

                {/* Show Optional Fields Toggle */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowOptional(!showOptional)}
                    className="flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
                  >
                    <span>{showOptional ? "Hide Optional Fields ▲" : "Show Optional Fields ▼"}</span>
                  </button>

                  {showOptional && (
                    <div className="mt-4 space-y-4 rounded-xl border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-850">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          Status
                        </label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value)}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          Teacher Biography
                        </label>
                        <textarea
                          rows={3}
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                          placeholder="Short bio or qualifications..."
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          Internal Administrative Notes
                        </label>
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 active:scale-95 disabled:opacity-60 transition"
                  >
                    {savingProfile ? "Saving..." : "✓ Save Teacher Information"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: Schedule (Weekly Working Hours) */}
          {activeTab === "schedule" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Teacher Schedule & Working Hours
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Configure weekly working hours and scheduled days off for {teacherDisplayName}
                </p>
              </div>

              {/* Quick Presets */}
              <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3.5 dark:border-teal-900/50 dark:bg-teal-950/20">
                <div className="text-xs font-bold text-teal-800 dark:text-teal-300 mb-2">
                  ⚡ Quick Presets:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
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
                    }}
                    className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-700 dark:bg-gray-800 dark:text-teal-300"
                  >
                    💼 Regular Hours (9:00 AM – 5:00 PM, Fri/Sat Off)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const mon = scheduleState["Monday"];
                      if (!mon) return;
                      setScheduleState((prev) => {
                        const next = { ...prev };
                        for (const d of DAYS_OF_WEEK) {
                          if (!next[d.key]?.is_off) {
                            next[d.key] = { ...next[d.key], start_time: mon.start_time, end_time: mon.end_time };
                          }
                        }
                        return next;
                      });
                    }}
                    className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-700 dark:bg-gray-800 dark:text-teal-300"
                  >
                    📋 Copy Monday schedule to all available days
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setScheduleState((prev) => {
                        const next = { ...prev };
                        for (const d of DAYS_OF_WEEK) {
                          next[d.key] = { is_off: false, start_time: "00:00", end_time: "24:00" };
                        }
                        return next;
                      });
                    }}
                    className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-700 dark:bg-gray-800 dark:text-teal-300"
                  >
                    🌐 Available 24 Hours
                  </button>
                </div>
              </div>

              {/* Weekly Days List */}
              <div className="divide-y divide-gray-100 dark:divide-gray-800 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden bg-white dark:bg-gray-850">
                {DAYS_OF_WEEK.map((day) => {
                  const state = scheduleState[day.key] || {
                    is_off: false,
                    start_time: "09:00",
                    end_time: "17:00",
                  };
                  const isOff = state.is_off;

                  return (
                    <div
                      key={day.key}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 transition-colors ${
                        isOff
                          ? "bg-gray-50/90 dark:bg-gray-900/60 opacity-80"
                          : "bg-white dark:bg-gray-850 hover:bg-teal-50/20"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-[190px]">
                        <button
                          type="button"
                          onClick={() => {
                            setScheduleState((prev) => ({
                              ...prev,
                              [day.key]: {
                                ...prev[day.key],
                                is_off: !prev[day.key]?.is_off,
                              },
                            }));
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                            isOff
                              ? "bg-red-100 text-red-700 border border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900"
                              : "bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                          }`}
                        >
                          <span className={`size-2 rounded-full ${isOff ? "bg-red-500" : "bg-emerald-500"}`} />
                          {isOff ? "Day Off" : "Working Day"}
                        </button>
                        <div className="text-xs font-bold text-gray-900 dark:text-gray-100">
                          {day.ar} <span className="font-normal text-gray-400">({day.en})</span>
                        </div>
                      </div>

                      {isOff ? (
                        <div className="text-xs font-medium text-red-500 dark:text-red-400">
                          🏖️ Scheduled day off for this teacher
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-gray-500 dark:text-gray-400">From:</span>
                            <select
                              value={state.start_time}
                              onChange={(e) =>
                                setScheduleState((prev) => ({
                                  ...prev,
                                  [day.key]: {
                                    ...prev[day.key],
                                    start_time: e.target.value,
                                  },
                                }))
                              }
                              className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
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
                                setScheduleState((prev) => ({
                                  ...prev,
                                  [day.key]: {
                                    ...prev[day.key],
                                    end_time: e.target.value,
                                  },
                                }))
                              }
                              className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-800 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                            >
                              {TIME_OPTIONS.filter((t) => t !== "00:00").map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSaveSchedule}
                  disabled={savingSchedule}
                  className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 active:scale-95 disabled:opacity-60 transition"
                >
                  {savingSchedule ? "Saving..." : "✓ Save Working Hours"}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Days Off */}
          {activeTab === "daysOff" && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Days Off & Holidays
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Weekly off days currently configured for {teacherDisplayName}:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                {DAYS_OF_WEEK.map((d) => {
                  const isOff = scheduleState[d.key]?.is_off;
                  return (
                    <div
                      key={d.key}
                      className={`p-4 rounded-xl border flex items-center justify-between ${
                        isOff
                          ? "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-900"
                          : "bg-gray-50 border-gray-200 dark:bg-gray-850 dark:border-gray-800"
                      }`}
                    >
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                        {d.ar} ({d.en})
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          isOff
                            ? "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                        }`}
                      >
                        {isOff ? "Day Off" : "Working"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: Courses Offered */}
          {activeTab === "courses" && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Courses & Programs Taught
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { name: "Arabic for Adults", icon: "📖" },
                  { name: "Arabic for Kids", icon: "🧒" },
                  { name: "Quran & Tajweed", icon: "🕌" },
                  { name: "Egyptian Colloquial Arabic", icon: "🗣️" },
                  { name: "Islamic Studies", icon: "✨" },
                ].map((c) => (
                  <div
                    key={c.name}
                    className="p-4 rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-850 flex items-center gap-3"
                  >
                    <span className="text-2xl">{c.icon}</span>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                      {c.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: Appointments */}
          {activeTab === "appointments" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Teacher Bookings & Appointments
                </h2>
                <Link
                  href={`/calendar`}
                  className="text-xs font-bold text-teal-600 hover:underline dark:text-teal-400"
                >
                  Open in Calendar &rarr;
                </Link>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-850">
                <p>View and manage live booked classes for this teacher in the calendar view.</p>
                <Link
                  href="/calendar"
                  className="mt-3 inline-block rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
                >
                  Go to Appointments Calendar
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
