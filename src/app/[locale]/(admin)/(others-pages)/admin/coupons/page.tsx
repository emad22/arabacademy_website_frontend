"use client";

import { useEffect, useState, useCallback, useMemo } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Coupon {
  id: number;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_uses?: number;
  used_count: number;
  starts_at?: string;
  expires_at?: string;
  is_active: boolean;
  created_at: string;
}

interface CouponFormState {
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_uses: number | "";
  starts_at: string;
  expires_at: string;
  is_active: boolean;
}

const emptyForm: CouponFormState = {
  code: "",
  discount_type: "percent",
  discount_value: 15,
  min_order_amount: 0,
  max_uses: "",
  starts_at: "",
  expires_at: "",
  is_active: true,
};

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CouponFormState>(emptyForm);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/coupons`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setCoupons(json.data || []);
        }
      }
    } catch {
      showToast("Network error loading coupons", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      const matchSearch =
        search === "" || c.code.toLowerCase().includes(search.toLowerCase());

      const matchStatus =
        selectedStatus === "all" ||
        (selectedStatus === "active" ? c.is_active : !c.is_active);

      return matchSearch && matchStatus;
    });
  }, [coupons, search, selectedStatus]);

  const generateRandomCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "ARAB-";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setForm((prev) => ({ ...prev, code }));
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    generateRandomCode();
    setShowModal(true);
  };

  const handleOpenEdit = (c: Coupon) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_amount: c.min_order_amount,
      max_uses: c.max_uses ?? "",
      starts_at: c.starts_at ? c.starts_at.substring(0, 10) : "",
      expires_at: c.expires_at ? c.expires_at.substring(0, 10) : "",
      is_active: c.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      showToast("Coupon code is required.", "error");
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem("aa_token");
      const url = editingId
        ? `${API_URL}/api/v1/cms/coupons/${editingId}`
        : `${API_URL}/api/v1/cms/coupons`;

      const method = editingId ? "PUT" : "POST";

      const payload = {
        ...form,
        max_uses: form.max_uses === "" ? null : form.max_uses,
        starts_at: form.starts_at || null,
        expires_at: form.expires_at || null,
      };

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        showToast(editingId ? "Coupon updated successfully!" : "Coupon created successfully!");
        setShowModal(false);
        fetchCoupons();
      } else {
        showToast(json.message || "Operation failed", "error");
      }
    } catch {
      showToast("Error saving coupon", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (c: Coupon) => {
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/coupons/${c.id}/toggle-status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setCoupons((prev) =>
          prev.map((item) =>
            item.id === c.id ? { ...item, is_active: !item.is_active } : item
          )
        );
        showToast(`Coupon is now ${!c.is_active ? "Active" : "Disabled"}`);
      }
    } catch {
      showToast("Failed to toggle status", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this coupon?")) return;

    setDeletingId(id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/coupons/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setCoupons((prev) => prev.filter((item) => item.id !== id));
        showToast("Coupon deleted successfully.");
      } else {
        showToast(json.message || "Failed to delete", "error");
      }
    } catch {
      showToast("Error deleting coupon", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast(`Copied "${text}" to clipboard!`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold flex items-center gap-3 transition-all transform animate-bounce ${
            toast.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          <span>{toast.type === "success" ? "✓" : "⚠"}</span>
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <span>Commerce</span>
            <span>/</span>
            <span>Promotions</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1">
            Coupons & Discount Codes
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Create promotional codes, seasonal discounts, and monitor redemption limits for checkout.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition active:scale-95"
        >
          <span className="text-base font-bold">+</span>
          <span>Create Coupon</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search coupons by code name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
          />
          <span className="absolute left-3.5 top-3 text-gray-400">🔍</span>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="all">All Coupons</option>
            <option value="active">Active Only</option>
            <option value="inactive">Disabled Only</option>
          </select>
        </div>
      </div>

      {/* Coupons Table / Grid */}
      {loading ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-gray-400">Loading coupons…</p>
        </div>
      ) : filteredCoupons.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="text-5xl mb-4">🏷️</div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
            No coupons found
          </h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto mb-6">
            {search
              ? "No coupon matching your search."
              : "Launch your first promotional discount code to boost enrollments."}
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition"
          >
            + Create Coupon
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCoupons.map((c) => {
            const isExpired = c.expires_at && new Date(c.expires_at) < new Date();
            const isMaxReached = c.max_uses && c.used_count >= c.max_uses;

            return (
              <div
                key={c.id}
                className={`bg-white dark:bg-gray-900 rounded-3xl border p-6 flex flex-col justify-between transition shadow-xs ${
                  c.is_active && !isExpired && !isMaxReached
                    ? "border-gray-100 dark:border-gray-800 hover:border-brand-200 dark:hover:border-brand-900/40"
                    : "border-dashed border-gray-300 dark:border-gray-700 opacity-75"
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className={`px-3 py-1 rounded-xl text-xs font-black tracking-wide uppercase ${
                        c.discount_type === "percent"
                          ? "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      }`}
                    >
                      {c.discount_type === "percent"
                        ? `${c.discount_value}% OFF`
                        : `$${c.discount_value} OFF`}
                    </span>

                    <button
                      onClick={() => handleToggleStatus(c)}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition ${
                        c.is_active
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {c.is_active ? "Active" : "Disabled"}
                    </button>
                  </div>

                  {/* Coupon Code Block */}
                  <div
                    onClick={() => copyToClipboard(c.code)}
                    className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/80 border border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-between cursor-pointer hover:border-brand-500 transition group mb-4"
                  >
                    <span className="font-mono text-base font-black text-gray-900 dark:text-white tracking-widest">
                      {c.code}
                    </span>
                    <span className="text-xs text-gray-400 group-hover:text-brand-600 font-semibold transition">
                      Copy 📋
                    </span>
                  </div>

                  {/* Details */}
                  <div className="space-y-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex justify-between">
                      <span>Redemptions:</span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {c.used_count} {c.max_uses ? `/ ${c.max_uses}` : "times (Unlimited)"}
                      </span>
                    </div>

                    {c.min_order_amount > 0 && (
                      <div className="flex justify-between">
                        <span>Min. Order Spend:</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          ${c.min_order_amount}
                        </span>
                      </div>
                    )}

                    {c.expires_at && (
                      <div className="flex justify-between">
                        <span>Expires On:</span>
                        <span
                          className={`font-bold ${
                            isExpired ? "text-red-600" : "text-gray-900 dark:text-white"
                          }`}
                        >
                          {new Date(c.expires_at).toLocaleDateString()} {isExpired && "(Expired)"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-4 mt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleOpenEdit(c)}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    disabled={deletingId === c.id}
                    className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/40 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition disabled:opacity-50"
                  >
                    {deletingId === c.id ? "…" : "🗑️ Delete"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                {editingId ? "Edit Coupon" : "Create New Coupon"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Code */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase text-gray-700 dark:text-gray-300">
                    Coupon Code <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generateRandomCode}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    🎲 Generate Random
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUMMER25"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2.5 font-mono uppercase font-black text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Discount Type
                  </label>
                  <select
                    value={form.discount_type}
                    onChange={(e) =>
                      setForm({ ...form, discount_type: e.target.value as any })
                    }
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ($)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Discount Value <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.discount_value}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        discount_value: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* Min Spend & Max Uses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Min Order Spend ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0 = No minimum"
                    value={form.min_order_amount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        min_order_amount: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Max Redemptions
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={form.max_uses}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        max_uses: e.target.value === "" ? "" : parseInt(e.target.value),
                      })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* Expiration Date */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Expiration Date (Optional)
                </label>
                <input
                  type="date"
                  value={form.expires_at}
                  onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                  className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Status Switch */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="coupon_is_active"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 text-brand-600 rounded-sm focus:ring-brand-500"
                />
                <label
                  htmlFor="coupon_is_active"
                  className="text-xs font-bold text-gray-800 dark:text-gray-200 cursor-pointer"
                >
                  Enable Coupon Code immediately
                </label>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-gray-900 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  {saving ? "Saving…" : editingId ? "Update Coupon" : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
