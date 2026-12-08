"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import CalendarWrapper from "@/components/calendar/CalendarWrapper";
import TeachersList from "@/components/teachers/TeachersList";
import CustomersList from "@/components/customers/CustomersList";
import ServicesList from "@/components/services/ServicesList";
import LocationsList from "@/components/locations/LocationsList";
import AppointmentPlusSyncTab from "./AppointmentPlusSyncTab";

export type AppointmentPlusTab =
  | "appointments"
  | "teachers"
  | "students"
  | "courses"
  | "locations"
  | "sync";

interface TabConfig {
  id: AppointmentPlusTab;
  label: string;
  subLabel?: string;
  icon: string;
}

const TABS: TabConfig[] = [
  {
    id: "appointments",
    label: "Appointments",
    subLabel: "Calendar & Grid",
    icon: "",
  },
  {
    id: "teachers",
    label: "Teachers",
    subLabel: "Staff & Hours",
    icon: "",
  },
  {
    id: "students",
    label: "Students",
    subLabel: "Customers & History",
    icon: "",
  },
  {
    id: "courses",
    label: "Courses",
    subLabel: "Services & Lessons",
    icon: "",
  },
  {
    id: "locations",
    label: "Locations",
    subLabel: "Branches & Rooms",
    icon: "",
  },
  {
    id: "sync",
    label: "Sync & Settings",
    subLabel: "API & Gateway",
    icon: "",
  },
];

function AppointmentPlusWorkspaceInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get("tab") as AppointmentPlusTab | null;
  const initialTab: AppointmentPlusTab =
    tabParam && TABS.some((t) => t.id === tabParam)
      ? tabParam
      : "appointments";

  const [activeTab, setActiveTab] = useState<AppointmentPlusTab>(initialTab);
  const [currentDateTime, setCurrentDateTime] = useState<string>("");

  useEffect(() => {
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentDateTime(
        now.toLocaleDateString("en-US", {
          month: "2-digit",
          day: "2-digit",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleTabChange = (tabId: AppointmentPlusTab) => {
    setActiveTab(tabId);
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set("tab", tabId);
    window.history.replaceState({}, "", newUrl.toString());
  };

  return (
    <div className="space-y-6">
      {/* Top Banner inspired by DaySmart Appointments */}
      <div className="overflow-hidden rounded-2xl border border-teal-700/20 bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-800 p-4 text-white shadow-md sm:p-6 dark:border-teal-900/40 dark:from-teal-950 dark:via-gray-900 dark:to-teal-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur-md ring-1 ring-white/20">
              <svg
                className="size-6 text-teal-200"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 3" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  DaySmart / Appointment Plus Hub
                </h1>
                <span className="hidden items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/30 sm:inline-flex">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <p className="mt-0.5 text-xs text-teal-100/80">
                Unified Academy Scheduling, Teacher Columns, Students & Resource Management
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:gap-4">
            {currentDateTime && (
              <div className="rounded-lg bg-black/20 px-3 py-1.5 backdrop-blur-sm">
                <span className="text-teal-200/80">Date & Time: </span>
                <span className="font-semibold text-white">{currentDateTime}</span>
              </div>
            )}
            <a
              href="https://account5.appointment-plus.com/ap/ap_admin_v2/appointments_index_v2.php?p=appts&first=yes"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white ring-1 ring-white/20 transition hover:bg-white/20 hover:text-white"
            >
              <span>DaySmart Portal</span>
              <span className="text-[11px]">↗</span>
            </a>
          </div>
        </div>

        {/* Horizontal Navigation Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-1 border-t border-white/15 pt-4">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`group relative flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? "bg-white text-teal-900 shadow-sm dark:bg-teal-500/20 dark:text-teal-200 dark:ring-1 dark:ring-teal-400/40"
                    : "text-teal-100/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="text-base">{tab.icon}</span>
                <span>{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-teal-600 dark:bg-teal-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Tab Content Panel */}
      <div className="relative min-h-[500px]">
        {activeTab === "appointments" && (
          <div className="animate-fadeIn">
            <CalendarWrapper />
          </div>
        )}

        {activeTab === "teachers" && (
          <div className="animate-fadeIn">
            <TeachersList />
          </div>
        )}

        {activeTab === "students" && (
          <div className="animate-fadeIn">
            <CustomersList />
          </div>
        )}

        {activeTab === "courses" && (
          <div className="animate-fadeIn">
            <ServicesList />
          </div>
        )}

        {activeTab === "locations" && (
          <div className="animate-fadeIn">
            <LocationsList />
          </div>
        )}

        {activeTab === "sync" && (
          <div className="animate-fadeIn">
            <AppointmentPlusSyncTab />
          </div>
        )}
      </div>
    </div>
  );
}

export default function AppointmentPlusWorkspace() {
  return (
    <Suspense
      fallback={
        <div className="flex h-96 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex flex-col items-center gap-3 text-gray-400">
            <span className="size-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
            <span className="text-sm font-medium">Loading Appointment Plus Hub…</span>
          </div>
        </div>
      }
    >
      <AppointmentPlusWorkspaceInner />
    </Suspense>
  );
}
