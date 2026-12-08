"use client";

import React, { useState, useEffect, useMemo } from "react";
import TablePagination from "@/components/common/TablePagination";

import { apiFetch } from "@/lib/apiFetch";

interface Customer {
  id: number;
  appointment_plus_customer_id: string | null;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  email: string | null;
  cell_phone: string | null;
  home_phone: string | null;
  city: string | null;
  status: string | null;
  ap_created_at: string | null;
}

async function fetchCustomers(params: Record<string, string> = {}): Promise<{ success: boolean; data: Customer[]; meta: any }> {
  const q = new URLSearchParams(params);
  const res = await apiFetch(`/api/v1/customers?${q}`, { cache: "no-store" });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.message || `Server error (${res.status})`);
  }
  return res.json();
}

async function syncCustomers(): Promise<{ success: boolean; message: string; data: any }> {
  const res = await apiFetch(`/api/v1/customers/sync`, {
    method: "POST",
  });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.message || `Sync failed (${res.status})`);
  }
  return res.json();
}

export default function CustomersList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortKey, setSortKey] = useState<keyof Customer | "full_name">("full_name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const handleSort = (key: keyof Customer | "full_name") => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all pages so we never miss any customers
      let allCustomers: Customer[] = [];
      let page = 1;
      let lastPage = 1;

      do {
        const res = await fetchCustomers({ per_page: "100", page: String(page) });
        if (!res.success) {
          setError("Failed to load customers.");
          return;
        }
        allCustomers = [...allCustomers, ...(res.data || [])];
        lastPage = res.meta?.last_page ?? 1;
        page++;
      } while (page <= lastPage);

      setCustomers(allCustomers);
    } catch (e: any) {
      setError(e.message || "Network error.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncMsg(null);
      const res = await syncCustomers();
      if (res.success) {
        setSyncMsg(`✓ ${res.data.created} created, ${res.data.updated} updated from AppointmentPlus`);
        await loadData();
        setTimeout(() => setSyncMsg(null), 4000);
      } else {
        setError(res.message || "Sync failed.");
      }
    } catch (e: any) {
      setError(e.message || "Sync failed.");
    } finally {
      setSyncing(false);
    }
  };

  const filtered = useMemo(() => customers.filter((c) => {
    const q = search.toLowerCase().trim();
    const matchSearch = !q ||
      c.first_name?.toLowerCase().includes(q) ||
      c.last_name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.cell_phone?.includes(q) ||
      c.city?.toLowerCase().includes(q);

    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    return matchSearch && matchStatus;
  }), [customers, search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const fullName = (c: Customer) =>
    [c.first_name, c.middle_name, c.last_name].filter(Boolean).join(" ") || "—";

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let aVal: string;
      let bVal: string;

      if (sortKey === "full_name") {
        aVal = fullName(a);
        bVal = fullName(b);
      } else if (sortKey === "ap_created_at") {
        aVal = a.ap_created_at ?? "";
        bVal = b.ap_created_at ?? "";
      } else {
        aVal = (a[sortKey] as string | null) ?? "";
        bVal = (b[sortKey] as string | null) ?? "";
      }

      const cmp = aVal.localeCompare(bVal, undefined, { sensitivity: "base", numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, currentPage, pageSize]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Students / Customers</h1>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 flex items-center gap-1.5"
        >
          <span className={syncing ? "animate-spin" : ""}>🔄</span>
          <span>{syncing ? "Syncing..." : "Sync from AP"}</span>
        </button>
      </div>

      {syncMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {syncMsg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
          ⚠️ {error}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200/80 shadow-xs dark:bg-gray-900 dark:border-gray-800">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search by name, email, phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            />
            <span className="absolute right-2.5 top-2 text-xs text-gray-400">🔍</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 focus:border-teal-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 transition"
            title="Print"
          >🖨️</button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-200 bg-[#f8fafc] text-[11px] font-semibold text-gray-600 dark:border-gray-800 dark:bg-gray-850 dark:text-gray-400">
                <th className="py-2.5 px-4 w-12">#</th>
                {([
                  { key: "full_name",                   label: "Name",    cls: "min-w-[200px]" },
                  { key: "email",                        label: "Email",   cls: "min-w-[180px]" },
                  { key: "cell_phone",                   label: "Phone",   cls: "min-w-[130px]" },
                  { key: "city",                         label: "City",    cls: "min-w-[100px]" },
                  { key: "status",                       label: "Status",  cls: "min-w-[90px]"  },
                  { key: "ap_created_at",                label: "Created", cls: "min-w-[110px]" },
                  { key: "appointment_plus_customer_id", label: "AP ID",   cls: "min-w-[80px] text-center" },
                ] as { key: keyof Customer | "full_name"; label: string; cls: string }[]).map(({ key, label, cls }) => (
                  <th
                    key={key}
                    onClick={() => handleSort(key)}
                    className={`py-2.5 px-4 ${cls} cursor-pointer select-none hover:text-teal-600 dark:hover:text-teal-400 transition-colors`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {label}
                      <span className="text-[10px] opacity-60">
                        {sortKey === key ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
                      </span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-600 border-t-transparent mb-2" />
                    <div>Loading customers...</div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400">
                    {customers.length === 0
                      ? "No customers yet. Click 'Sync from AP' to import."
                      : "No customers match your search."}
                  </td>
                </tr>
              ) : (
                paginated.map((c, i) => {
                  const isActive = c.status === "Active" || !c.status;
                  const itemIndex = (currentPage - 1) * pageSize + i + 1;
                  return (
                    <tr key={c.id} className="hover:bg-teal-50/20 dark:hover:bg-gray-850/50 transition-colors">
                      <td className="py-2 px-4 text-gray-400 font-mono">{itemIndex}</td>
                      <td className="py-2 px-4">
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {fullName(c)}
                        </span>
                      </td>
                      <td className="py-2 px-4">
                        {c.email ? (
                          <a href={`mailto:${c.email}`} className="text-[#0d7e74] hover:underline dark:text-teal-400 truncate block max-w-[200px]">
                            {c.email}
                          </a>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {c.cell_phone || c.home_phone || <span className="text-gray-400">—</span>}
                      </td>
                      <td className="py-2 px-4 text-gray-600 dark:text-gray-400">
                        {c.city || <span className="text-gray-400">—</span>}
                      </td>
                      <td className="py-2 px-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-emerald-500 text-[9px]">✓</span>
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-500">
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-rose-500 text-[9px]">⊘</span>
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-gray-500 dark:text-gray-400 text-[11px] whitespace-nowrap">
                        {c.ap_created_at
                          ? new Date(c.ap_created_at).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="py-2 px-4 text-center text-gray-400 font-mono text-[10px]">
                        {c.appointment_plus_customer_id || "—"}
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
          totalItems={sorted.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 15, 25, 50]}
          itemName="students"
        />
      </div>
    </div>
  );
}
