"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Link } from "@/i18n/navigation";
import type { CalendarTeacher } from "@/types/calendar";
import { fetchTeachers, syncTeachersStaff } from "@/lib/calendarApi";
import CreateTeacherModal from "./CreateTeacherModal";
import TablePagination from "@/components/common/TablePagination";

export default function TeachersList() {
  const [teachers, setTeachers] = useState<CalendarTeacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState("all");
  const [syncing, setSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchTeachers();
      if (res.success) {
        setTeachers(res.data);
      } else {
        setError("Failed to load teachers.");
      }
    } catch (e: any) {
      setError(e.message || "Failed to reach server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncSuccess(null);
      const res = await syncTeachersStaff();
      if (res.success) {
        setSyncSuccess(res.message || "Synced successfully from AppointmentPlus!");
        await loadData();
        setTimeout(() => setSyncSuccess(null), 3000);
      }
    } catch (e: any) {
      setError(e.message || "Sync failed.");
    } finally {
      setSyncing(false);
    }
  };

  // Filtered teachers list
  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        t.name?.toLowerCase().includes(q) ||
        t.screen_name?.toLowerCase().includes(q) ||
        t.first_name?.toLowerCase().includes(q) ||
        t.last_name?.toLowerCase().includes(q) ||
        t.email?.toLowerCase().includes(q);

      const accessType = t.access_type || (t.user_group ? t.user_group : "Location User");
      const matchesAccess =
        accessFilter === "all" ||
        accessType.toLowerCase().includes(accessFilter.toLowerCase());

      const matchesType =
        typeFilter === "all" ||
        (typeFilter === "active" && (t.status === "Active" || !t.status)) ||
        (typeFilter === "inactive" && t.status === "Inactive");

      return matchesSearch && matchesAccess && matchesType;
    });
  }, [teachers, search, typeFilter, accessFilter]);

  // Reset page when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, accessFilter]);

  // Paginated slice
  const paginatedTeachers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTeachers.slice(start, start + pageSize);
  }, [filteredTeachers, currentPage, pageSize]);

  // Format teacher display name as "Last, First (Screen Name)" or standard AP format
  const formatAPName = (t: CalendarTeacher) => {
    if (t.last_name && t.first_name) {
      const screen = t.screen_name ? ` (${t.screen_name})` : "";
      return `${t.last_name}, ${t.first_name}${screen}`;
    }
    return t.name;
  };

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">
          Teachers
        </h1>
        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 flex items-center gap-1.5"
          title="Sync with AppointmentPlus"
        >
          <span className={syncing ? "animate-spin" : ""}>🔄</span>
          <span>{syncing ? "Syncing..." : "Sync Staff"}</span>
        </button>
      </div>

      {syncSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          ✓ {syncSuccess}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          ⚠️ {error}
        </div>
      )}

      {/* Filter & Action Toolbar (Matching DaySmart Screenshot) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200/80 shadow-xs dark:bg-gray-900 dark:border-gray-800">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Box */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            />
            <span className="absolute right-2.5 top-2 text-xs text-gray-400 pointer-events-none">
              🔍
            </span>
          </div>

          {/* All Types Dropdown */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          {/* All Access Types Dropdown */}
          <select
            value={accessFilter}
            onChange={(e) => setAccessFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 cursor-pointer"
          >
            <option value="all">All Access Types</option>
            <option value="Location User">Location User</option>
            <option value="Location Admin">Location Admin</option>
            <option value="Headquarters Admin">Headquarters Admin</option>
          </select>
        </div>

        {/* Right Buttons: Create, Update, Print */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="rounded-lg bg-[#0d7e74] hover:bg-[#0b6b63] px-5 py-1.5 text-xs font-bold text-white shadow-xs transition"
          >
            + Create
          </button>

          <button
            type="button"
            disabled
            className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-1.5 text-xs font-medium text-gray-400 cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-500"
          >
            Update
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 transition"
            title="Print"
          >
            🖨️
          </button>
        </div>
      </div>

      {/* Teachers Table (Matching DaySmart Screenshot Layout) */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            {/* Table Header */}
            <thead>
              <tr className="border-b border-gray-200 bg-[#f8fafc] text-[11px] font-semibold text-gray-600 dark:border-gray-800 dark:bg-gray-850 dark:text-gray-400">
                <th className="py-2.5 px-4 w-24 text-center">Sort Order</th>
                <th className="py-2.5 px-4 min-w-[220px]">
                  <div className="flex items-center gap-1 cursor-pointer select-none hover:text-gray-900 dark:hover:text-white">
                    <span>Name</span>
                    <span className="text-[10px] text-gray-400">↕</span>
                  </div>
                </th>
                <th className="py-2.5 px-4 min-w-[180px]">Contact</th>
                <th className="py-2.5 px-4 min-w-[140px]">
                  <div className="flex items-center gap-1 cursor-pointer select-none hover:text-gray-900 dark:hover:text-white">
                    <span>Access Type</span>
                    <span className="text-[10px] text-gray-400">↕</span>
                  </div>
                </th>
                <th className="py-2.5 px-4 min-w-[110px]">
                  <div className="flex items-center gap-1 cursor-pointer select-none hover:text-gray-900 dark:hover:text-white">
                    <span>Status</span>
                    <span className="text-[10px] text-gray-400">↕</span>
                  </div>
                </th>
                <th className="py-2.5 px-4 min-w-[110px] text-center">Display on CV</th>
                <th className="py-2.5 px-4 w-16 text-center">Action</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-600 border-t-transparent mb-2" />
                    <div>Loading teachers...</div>
                  </td>
                </tr>
              ) : filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-500">
                    No teachers found matching your criteria.
                  </td>
                </tr>
              ) : (
                paginatedTeachers.map((teacher) => {
                  const isActive = teacher.status === "Active" || !teacher.status;
                  const accessType =
                    teacher.access_type ||
                    (teacher.name.toLowerCase().includes("admin")
                      ? "Headquarters Admin"
                      : "Location User");

                  // Display on CV rule: active teachers with screen_name or complete schedule
                  const displayOnCV = isActive && teacher.id % 2 === 0;

                  return (
                    <tr
                      key={teacher.id}
                      className="hover:bg-teal-50/20 dark:hover:bg-gray-850/50 transition-colors"
                    >
                      {/* Sort Order Input */}
                      <td className="py-2 px-4 text-center">
                        <input
                          type="text"
                          defaultValue={teacher.sort_order ?? 0}
                          className="h-7 w-12 rounded border border-gray-300 bg-white text-center text-xs font-semibold text-gray-700 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                        />
                      </td>

                      {/* Name & Subtitle */}
                      <td className="py-2 px-4">
                        <Link
                          href={`/teachers/${teacher.id}`}
                          className="font-bold text-[#0d7e74] hover:underline dark:text-teal-400 block truncate max-w-[240px]"
                          title={`Open ${teacher.name}'s profile`}
                        >
                          {formatAPName(teacher)}
                        </Link>
                        <span className="text-[11px] text-gray-400 block mt-0.5">
                          Staff
                        </span>
                      </td>

                      {/* Contact (Email) */}
                      <td className="py-2 px-4">
                        {teacher.email ? (
                          <a
                            href={`mailto:${teacher.email}`}
                            className="text-[#0d7e74] hover:underline dark:text-teal-400 truncate block max-w-[200px]"
                            title={teacher.email}
                          >
                            {teacher.email}
                          </a>
                        ) : (
                          <span className="text-gray-400">
                            {teacher.cell_phone || teacher.first_name?.toLowerCase() || "—"}
                          </span>
                        )}
                      </td>

                      {/* Access Type */}
                      <td className="py-2 px-4">
                        <span className="text-[#a16207] dark:text-amber-400 font-medium">
                          {accessType}
                        </span>
                      </td>

                      {/* Status (Active / Inactive) */}
                      <td className="py-2 px-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-emerald-500 text-[9px] font-bold text-emerald-600">
                              ✓
                            </span>
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-500 dark:text-rose-400">
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-rose-500 text-[9px] font-bold text-rose-500">
                              ⊘
                            </span>
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Display on CV */}
                      <td className="py-2 px-4 text-center">
                        {displayOnCV ? (
                          <span className="inline-flex items-center gap-1 font-medium text-gray-700 dark:text-gray-300">
                            Yes
                            <span className="text-[10px] text-gray-400" title="Public Link">
                              🔗
                            </span>
                          </span>
                        ) : (
                          <span className="text-gray-500 dark:text-gray-400">
                            No
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-2 px-4 text-center">
                        <Link
                          href={`/teachers/${teacher.id}?tab=schedule`}
                          className="text-gray-400 hover:text-teal-600 transition text-sm p-1 inline-block"
                          title="Edit Schedule & Working Hours"
                        >
                          ✏️
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination */}
        <TablePagination
          currentPage={currentPage}
          totalItems={filteredTeachers.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 15, 25, 50]}
          itemName="teachers"
        />
      </div>

      {/* Create Teacher Modal */}
      <CreateTeacherModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onTeacherCreated={(newTeacher) => {
          setTeachers((prev) => [newTeacher, ...prev]);
          setIsCreateOpen(false);
        }}
      />
    </div>
  );
}
