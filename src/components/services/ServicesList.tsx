"use client";

import React, { useState, useEffect, useMemo } from "react";
import TablePagination from "@/components/common/TablePagination";

interface Service {
  id: number;
  appointment_plus_service_id: string | null;
  name: string | null;
  description: string | null;
  duration_minutes: number | null;
  price: string | null;
  currency: string | null;
  color: string | null;
  category: string | null;
  status: string | null;
  allow_online_booking: boolean;
  sort_order: number | null;
}

import { apiFetch } from "@/lib/apiFetch";

async function fetchServices(): Promise<{ success: boolean; data: Service[] }> {
  const res = await apiFetch("/api/v1/services", { cache: "no-store" });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.message || `Server error (${res.status})`);
  }
  return res.json();
}

async function syncServices(): Promise<{ success: boolean; message: string; data: any }> {
  const res = await apiFetch("/api/v1/services/sync", {
    method: "POST",
  });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.message || `Sync failed (${res.status})`);
  }
  return res.json();
}

export default function ServicesList() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetchServices();
      if (res.success) setServices(res.data);
      else setError("Failed to load services.");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSync = async () => {
    try {
      setSyncing(true);
      const res = await syncServices();
      if (res.success) {
        setSyncMsg(`✓ ${res.data.created} created, ${res.data.updated} updated`);
        await loadData();
        setTimeout(() => setSyncMsg(null), 4000);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

  const filtered = useMemo(() => services.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.name?.toLowerCase().includes(q) || s.category?.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || s.status === statusFilter;
    return matchSearch && matchStatus;
  }), [services, search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const formatDuration = (mins: number | null) => {
    if (!mins) return "—";
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60), m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const formatPrice = (price: string | null, currency: string | null) => {
    if (!price || parseFloat(price) === 0) return "Free";
    return `${parseFloat(price).toFixed(2)} ${currency || "USD"}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Services / Lessons</h1>
        <button onClick={handleSync} disabled={syncing}
          className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 flex items-center gap-1.5">
          <span className={syncing ? "animate-spin" : ""}>🔄</span>
          <span>{syncing ? "Syncing..." : "Sync from AP"}</span>
        </button>
      </div>

      {syncMsg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">{syncMsg}</div>}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">⚠️ {error}</div>}

      <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-gray-200/80 shadow-xs dark:bg-gray-900 dark:border-gray-800">
        <div className="relative w-64">
          <input type="text" placeholder="Search services…" value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-3 pr-8 text-xs text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200" />
          <span className="absolute right-2.5 top-2 text-xs text-gray-400">🔍</span>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
          <option value="all">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-200 bg-[#f8fafc] text-[11px] font-semibold text-gray-600 dark:border-gray-800 dark:text-gray-400">
                <th className="py-2.5 px-4 w-8">#</th>
                <th className="py-2.5 px-4 min-w-[200px]">Service Name</th>
                <th className="py-2.5 px-4 min-w-[120px]">Category</th>
                <th className="py-2.5 px-4 min-w-[100px]">Duration</th>
                <th className="py-2.5 px-4 min-w-[100px]">Price</th>
                <th className="py-2.5 px-4 min-w-[90px]">Status</th>
                <th className="py-2.5 px-4 min-w-[90px] text-center">Online</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr><td colSpan={7} className="py-12 text-center text-gray-500">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-600 border-t-transparent mb-2" />
                  <div>Loading services...</div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-gray-400">
                  {services.length === 0 ? "No services yet. Click 'Sync from AP' to import." : "No services match your search."}
                </td></tr>
              ) : (
                paginated.map((s, i) => {
                  const isActive = s.status === "Active" || !s.status;
                  const itemIndex = (currentPage - 1) * pageSize + i + 1;
                  return (
                    <tr key={s.id} className="hover:bg-teal-50/20 dark:hover:bg-gray-850/50 transition-colors">
                      <td className="py-2 px-4 text-gray-400">{itemIndex}</td>
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2">
                          {s.color && (
                            <span className="flex h-3 w-3 rounded-full flex-shrink-0" style={{ background: s.color }} />
                          )}
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{s.name || "—"}</span>
                        </div>
                        {s.description && (
                          <span className="text-[10px] text-gray-400 block truncate max-w-[220px]">{s.description}</span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-amber-700 dark:text-amber-400 font-medium">{s.category || "—"}</td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">{formatDuration(s.duration_minutes)}</td>
                      <td className="py-2 px-4 font-semibold text-gray-800 dark:text-gray-200">{formatPrice(s.price, s.currency)}</td>
                      <td className="py-2 px-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-emerald-500 text-[9px]">✓</span>Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-500">
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-rose-500 text-[9px]">⊘</span>Inactive
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-center">
                        {s.allow_online_booking ? (
                          <span className="text-emerald-600 font-bold">✓</span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          currentPage={currentPage}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 15, 25, 50]}
          itemName="courses / services"
        />
      </div>
    </div>
  );
}
