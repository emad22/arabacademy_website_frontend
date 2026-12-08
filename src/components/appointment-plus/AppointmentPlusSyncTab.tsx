"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";

interface SyncStatusData {
  configured: boolean;
  site_id: string | null;
  base_url: string;
  connected: boolean;
  latency_ms: number | null;
  error: string | null;
  counts: {
    teachers: { total: number; active: number; synced: number };
    customers: { total: number; synced: number };
    services: { total: number; active: number; synced: number };
    locations: { total: number; synced: number };
    appointments: { total: number; upcoming: number; synced: number };
  };
  last_checked: string;
}

export default function AppointmentPlusSyncTab() {
  const [status, setStatus] = useState<SyncStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingModule, setSyncingModule] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/v1/appointment-plus/status");
      const json = await res.json();
      if (json.success) {
        setStatus(json.data);
      } else {
        setNotification({
          type: "error",
          message: json.message || "Failed to load connection status.",
        });
      }
    } catch {
      setNotification({
        type: "error",
        message: "Network error connecting to AppointmentPlus status API.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleSyncModule = async (moduleName: string, endpoint: string) => {
    try {
      setSyncingModule(moduleName);
      setNotification(null);
      const res = await apiFetch(endpoint, { method: "POST" });
      const json = await res.json();
      if (json.success || res.ok) {
        setNotification({
          type: "success",
          message: `Successfully synchronized ${moduleName} with AppointmentPlus!`,
        });
        await fetchStatus();
      } else {
        setNotification({
          type: "error",
          message: json.message || `Failed to sync ${moduleName}.`,
        });
      }
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err.message || `Error syncing ${moduleName}.`,
      });
    } finally {
      setSyncingModule(null);
    }
  };

  const handleSyncAll = async () => {
    try {
      setSyncingAll(true);
      setNotification(null);
      const res = await apiFetch("/api/v1/appointment-plus/sync-all", {
        method: "POST",
      });
      const json = await res.json();
      if (json.success) {
        setNotification({
          type: "success",
          message: "All modules & appointments synchronized with AppointmentPlus successfully!",
        });
        await fetchStatus();
      } else {
        setNotification({
          type: "error",
          message: json.message || "Full sync failed.",
        });
      }
    } catch {
      setNotification({
        type: "error",
        message: "Error executing full synchronization.",
      });
    } finally {
      setSyncingAll(false);
    }
  };

  const counts = status?.counts;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`flex items-center justify-between rounded-xl p-4 text-sm font-medium transition-all ${
            notification.type === "success"
              ? "border border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300"
              : "border border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">
              {notification.type === "success" ? "✓" : "⚠️"}
            </span>
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Connection Status Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400">
              <svg
                className="size-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  AppointmentPlus API Gateway
                </h3>
                {loading ? (
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    Checking...
                  </span>
                ) : status?.connected ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Connected & Live ({status.latency_ms}ms)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-950/50 dark:text-amber-400">
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    Offline / Local Cache Mode
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Endpoint:{" "}
                <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-mono dark:bg-gray-800">
                  {status?.base_url || "https://account5.appointment-plus.com"}
                </code>{" "}
                • Site ID:{" "}
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {status?.site_id || "Configured"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={fetchStatus}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              🔄 Refresh Status
            </button>
            <button
              onClick={handleSyncAll}
              disabled={syncingAll}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
            >
              {syncingAll ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Syncing All Modules...
                </>
              ) : (
                <>
                  <span>⚡</span>
                  Sync Everything Now
                </>
              )}
            </button>
            <a
              href="https://account5.appointment-plus.com/ap/ap_admin_v2/appointments_index_v2.php?p=appts&first=yes"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-700 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
            >
              <span>External DaySmart Portal</span>
              <span>↗</span>
            </a>
          </div>
        </div>
      </div>

      {/* Sync Modules Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* Teachers */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">👨‍🏫</span>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Teachers & Staff
                </h4>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {counts?.teachers.total ?? 0} Teachers
              </span>
            </div>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              Active: {counts?.teachers.active ?? 0} • Synced with AP ID:{" "}
              {counts?.teachers.synced ?? 0}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={() => handleSyncModule("Teachers", "/api/v1/teachers/sync")}
              disabled={syncingModule === "Teachers"}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              {syncingModule === "Teachers" ? "Syncing..." : "Sync Teachers Now"}
            </button>
          </div>
        </div>

        {/* Students / Customers */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">👨‍🎓</span>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Students (Customers)
                </h4>
              </div>
              <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                {counts?.customers.total ?? 0} Students
              </span>
            </div>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              Synced with AP Customer ID: {counts?.customers.synced ?? 0}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={() =>
                handleSyncModule("Students", "/api/v1/customers/sync")
              }
              disabled={syncingModule === "Students"}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              {syncingModule === "Students" ? "Syncing..." : "Sync Students Now"}
            </button>
          </div>
        </div>

        {/* Services & Courses */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">📚</span>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Courses & Services
                </h4>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                {counts?.services.total ?? 0} Courses
              </span>
            </div>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              Active: {counts?.services.active ?? 0} • Synced with AP Service ID:{" "}
              {counts?.services.synced ?? 0}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={() =>
                handleSyncModule("Services", "/api/v1/services/sync")
              }
              disabled={syncingModule === "Services"}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              {syncingModule === "Services" ? "Syncing..." : "Sync Courses Now"}
            </button>
          </div>
        </div>

        {/* Locations */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">📍</span>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Locations & Branches
                </h4>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                {counts?.locations.total ?? 0} Locations
              </span>
            </div>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              Synced with AP Location ID: {counts?.locations.synced ?? 0}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={() =>
                handleSyncModule("Locations", "/api/v1/locations/sync")
              }
              disabled={syncingModule === "Locations"}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              {syncingModule === "Locations" ? "Syncing..." : "Sync Locations Now"}
            </button>
          </div>
        </div>

        {/* Appointments Calendar */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">📅</span>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Appointments & Calendar
                </h4>
              </div>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                {counts?.appointments.total ?? 0} Total
              </span>
            </div>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              Upcoming: {counts?.appointments.upcoming ?? 0} • Synced:{" "}
              {counts?.appointments.synced ?? 0}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={handleSyncAll}
              disabled={syncingAll}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              {syncingAll ? "Syncing..." : "Sync Appointments Now"}
            </button>
          </div>
        </div>

        {/* Live Webhook / Sync Settings Info */}
        <div className="flex flex-col justify-between rounded-2xl border border-dashed border-gray-300 bg-gray-50/50 p-5 dark:border-gray-700 dark:bg-gray-800/20">
          <div>
            <h4 className="font-semibold text-gray-900 dark:text-white">
              Automated Background Sync
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
              Background cron processes sync appointments and teacher availability every 15 minutes. Booking slots are verified live with DaySmart/AppointmentPlus in real time upon scheduling.
            </p>
          </div>
          <div className="mt-4 text-[11px] font-mono text-gray-400 dark:text-gray-500">
            Last checked: {status ? new Date(status.last_checked).toLocaleTimeString() : "—"}
          </div>
        </div>
      </div>
    </div>
  );
}
