"use client";

import React, { useEffect, useState } from "react";
import { apiDelete, apiFetch, apiGet } from "@/lib/apiFetch";

interface Submission {
  id: number;
  form_type: string;
  page_slug: string | null;
  data: Record<string, any>;
  status: "new" | "read" | "archived";
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

interface Counters {
  total: number;
  new: number;
  contact_us: number;
  newsletter: number;
  bookings: number;
}

export default function FormsAdminPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [counters, setCounters] = useState<Counters>({
    total: 0,
    new: 0,
    contact_us: 0,
    newsletter: 0,
    bookings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedType !== "all") params.append("form_type", selectedType);
      if (selectedStatus !== "all") params.append("status", selectedStatus);
      if (search.trim()) params.append("search", search.trim());

      const res = await apiGet<{ success: boolean; data: { data: Submission[] }; counters: Counters }>(
        `/api/v1/cms/form-submissions?${params.toString()}`
      );

      if (res.success) {
        setSubmissions(res.data?.data || []);
        if (res.counters) setCounters(res.counters);
      }
    } catch (err) {
      console.error("Failed to load submissions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedType, selectedStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSubmissions();
  };

  const handleView = async (item: Submission) => {
    setSelectedSubmission(item);
    setModalOpen(true);
    if (item.status === "new") {
      try {
        await apiFetch(`/api/v1/cms/form-submissions/${item.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "read" }),
        });
        setSubmissions((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, status: "read" } : s))
        );
        setCounters((prev) => ({ ...prev, new: Math.max(0, prev.new - 1) }));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleStatusChange = async (id: number, nextStatus: "new" | "read" | "archived") => {
    try {
      await apiFetch(`/api/v1/cms/form-submissions/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s))
      );
      if (selectedSubmission?.id === id) {
        setSelectedSubmission((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this submission?")) return;
    try {
      await apiDelete(`/api/v1/cms/form-submissions/${id}`);
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
      if (selectedSubmission?.id === id) setModalOpen(false);
    } catch (err) {
      console.error("Failed to delete submission:", err);
    }
  };

  const getBadge = (type: string) => {
    switch (type) {
      case "contact_us":
      case "contact":
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">✉️ Contact Us</span>;
      case "newsletter":
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">📬 Newsletter</span>;
      case "course_booking":
      case "booking":
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">🎓 Course Booking</span>;
      default:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">📋 {type}</span>;
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Forms & Submissions</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage incoming messages, leads, bookings, and newsletter subscriptions from your website.
          </p>
        </div>
        <button
          onClick={fetchSubmissions}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Quick Counter Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{counters.total}</p>
        </div>
        <div className="p-4 bg-white dark:bg-gray-900 rounded-xl border border-emerald-200 dark:border-emerald-800/40 shadow-sm bg-emerald-50/20">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">New Unread</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{counters.new}</p>
        </div>
        <div className="p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact Us</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{counters.contact_us}</p>
        </div>
        <div className="p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Newsletters</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{counters.newsletter}</p>
        </div>
        <div className="p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Bookings</p>
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">{counters.bookings}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none"
          >
            <option value="all">All Form Types</option>
            <option value="contact_us">Contact Us</option>
            <option value="newsletter">Newsletter</option>
            <option value="course_booking">Course Booking</option>
            <option value="general">General</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="new">New (Unread)</option>
            <option value="read">Read</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-72">
          <input
            type="text"
            placeholder="Search email, name, page..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none"
          />
          <button
            type="submit"
            className="px-3 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
          >
            Search
          </button>
        </form>
      </div>

      {/* Submissions Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-gray-400">Loading submissions...</div>
        ) : submissions.length === 0 ? (
          <div className="p-16 text-center">
            <div className="text-4xl mb-3">📬</div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">No submissions found</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              When visitors fill out forms on your website, their messages will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase font-semibold text-gray-500 border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Sender / Contact</th>
                  <th className="px-6 py-4">Message Snippet</th>
                  <th className="px-6 py-4">Source Page</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {submissions.map((sub) => {
                  const data = sub.data || {};
                  const senderName = data.name || data.full_name || "—";
                  const senderEmail = data.email || "—";
                  const senderPhone = data.phone || data.tel || "";
                  const messageText = data.message || data.notes || data.comment || "—";

                  return (
                    <tr
                      key={sub.id}
                      className={`hover:bg-gray-50 dark:hover:bg-gray-800/40 transition ${
                        sub.status === "new" ? "bg-emerald-50/30 dark:bg-emerald-950/10 font-medium" : ""
                      }`}
                    >
                      <td className="px-6 py-4">{getBadge(sub.form_type)}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white">{senderName}</div>
                        <div className="text-xs text-gray-500">{senderEmail}</div>
                        {senderPhone && <div className="text-xs text-gray-400">{senderPhone}</div>}
                      </td>
                      <td className="px-6 py-4 max-w-xs truncate text-gray-600 dark:text-gray-400">
                        {messageText}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500">
                        {sub.page_slug ? `/${sub.page_slug}` : "Homepage"}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(sub.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        {sub.status === "new" ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            New
                          </span>
                        ) : sub.status === "read" ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            Read
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                            Archived
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => handleView(sub)}
                          className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 dark:bg-blue-900/30 rounded-md"
                        >
                          View Details
                        </button>
                        <button
                          onClick={() => handleDelete(sub.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-red-600 hover:text-red-800 bg-red-50 dark:bg-red-900/30 rounded-md"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submission Details Modal */}
      {modalOpen && selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Submission Details</h3>
                {getBadge(selectedSubmission.form_type)}
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-gray-100 dark:border-gray-800 text-xs">
                <div>
                  <span className="text-gray-400">Date & Time:</span>
                  <p className="font-semibold text-gray-700 dark:text-gray-200 mt-0.5">
                    {new Date(selectedSubmission.created_at).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">Source Page:</span>
                  <p className="font-semibold text-gray-700 dark:text-gray-200 mt-0.5">
                    {selectedSubmission.page_slug ? `/${selectedSubmission.page_slug}` : "Homepage"}
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">IP Address:</span>
                  <p className="font-mono text-gray-700 dark:text-gray-200 mt-0.5">
                    {selectedSubmission.ip_address || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">Current Status:</span>
                  <p className="font-semibold capitalize text-gray-700 dark:text-gray-200 mt-0.5">
                    {selectedSubmission.status}
                  </p>
                </div>
              </div>

              {/* Form Data Fields */}
              <div className="space-y-3">
                <h4 className="text-xs uppercase font-bold text-gray-400 tracking-wider">Submitted Form Fields</h4>
                <div className="space-y-2">
                  {Object.entries(selectedSubmission.data || {}).map(([key, val]) => (
                    <div key={key} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                      <span className="text-xs font-bold text-gray-500 uppercase">{key.replace(/_/g, " ")}:</span>
                      <p className="text-sm text-gray-900 dark:text-white mt-1 whitespace-pre-wrap font-medium">
                        {String(val)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/40 border-t border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Change Status:</span>
                <select
                  value={selectedSubmission.status}
                  onChange={(e) => handleStatusChange(selectedSubmission.id, e.target.value as any)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                >
                  <option value="new">New</option>
                  <option value="read">Read</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                {selectedSubmission.data?.email && (
                  <a
                    href={`mailto:${selectedSubmission.data.email}?subject=Reply to your inquiry - Arab Academy`}
                    className="px-3 py-1.5 text-xs font-bold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
                  >
                    ✉️ Reply via Email
                  </a>
                )}
                <button
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-800 dark:text-gray-300"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}