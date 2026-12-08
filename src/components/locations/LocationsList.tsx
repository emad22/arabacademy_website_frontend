"use client";

import React, { useState, useEffect, useMemo } from "react";
import TablePagination from "@/components/common/TablePagination";

interface Location {
  id: number;
  appointment_plus_location_id: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  status: string | null;
  timezone_id: string | null;
}

import { apiFetch } from "@/lib/apiFetch";

async function fetchLocations(): Promise<{ success: boolean; data: Location[] }> {
  const res = await apiFetch("/api/v1/locations", { cache: "no-store" });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.message || `Server error (${res.status})`);
  }
  return res.json();
}

async function syncLocations(): Promise<{ success: boolean; message: string; data: any }> {
  const res = await apiFetch("/api/v1/locations/sync", {
    method: "POST",
  });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.message || `Sync failed (${res.status})`);
  }
  return res.json();
}

export default function LocationsList() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetchLocations();
      if (res.success) setLocations(res.data);
      else setError("Failed to load locations.");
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
      const res = await syncLocations();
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

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return locations.slice(start, start + pageSize);
  }, [locations, currentPage, pageSize]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Locations / Branches</h1>
        <button onClick={handleSync} disabled={syncing}
          className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 flex items-center gap-1.5">
          <span className={syncing ? "animate-spin" : ""}>🔄</span>
          <span>{syncing ? "Syncing..." : "Sync from AP"}</span>
        </button>
      </div>

      {syncMsg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">{syncMsg}</div>}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">⚠️ {error}</div>}

      {/* Cards grid for locations */}
      {loading ? (
        <div className="py-12 text-center text-gray-500">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent mb-3" />
          <div>Loading locations...</div>
        </div>
      ) : locations.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
          <div className="text-4xl mb-3">🏢</div>
          <p className="text-sm text-gray-500">No locations yet.</p>
          <p className="text-xs text-gray-400 mt-1">Click "Sync from AP" to import your branches.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginated.map((loc) => {
              const isActive = loc.status === "Active" || !loc.status;
              return (
                <div key={loc.id}
                  className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs hover:shadow-sm transition dark:border-gray-800 dark:bg-gray-900">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 text-lg dark:bg-teal-950/50 dark:text-teal-400">
                        🏢
                      </span>
                      <div>
                        <h3 className="font-bold text-sm text-gray-900 dark:text-white">{loc.name || "—"}</h3>
                        <span className="text-[10px] text-gray-400">ID: {loc.appointment_plus_location_id || "local"}</span>
                      </div>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      isActive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-600"
                    }`}>
                      {isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
                    {(loc.address || loc.city) && (
                      <div className="flex items-start gap-1.5">
                        <span className="text-gray-400 mt-0.5">📍</span>
                        <span>{[loc.address, loc.city, loc.country].filter(Boolean).join(", ")}</span>
                      </div>
                    )}
                    {loc.phone && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-gray-400">📞</span>
                        <a href={`tel:${loc.phone}`} className="text-teal-600 hover:underline">{loc.phone}</a>
                      </div>
                    )}
                    {loc.email && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-gray-400">✉️</span>
                        <a href={`mailto:${loc.email}`} className="text-teal-600 hover:underline truncate">{loc.email}</a>
                      </div>
                    )}
                    {loc.timezone_id && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-gray-400">🕐</span>
                        <span>{loc.timezone_id}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
            <TablePagination
              currentPage={currentPage}
              totalItems={locations.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[6, 9, 15, 30]}
              itemName="locations"
            />
          </div>
        </div>
      )}
    </div>
  );

}
