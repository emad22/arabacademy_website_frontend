"use client";

import { useEffect, useState, useCallback } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "editor" | "author" | "viewer";
  phone?: string;
  avatar?: string;
  is_active: boolean;
  created_at?: string;
}

interface Meta {
  current_page: number;
  last_page: number;
  total: number;
}

const ROLES = ["admin", "editor", "author", "viewer"] as const;

const roleConfig: Record<string, { label: string; color: string; icon: string; desc: string }> = {
  admin:  { label: "Admin",  color: "bg-red-50 text-red-700 border border-red-200",       icon: "👑", desc: "Full access to all features" },
  editor: { label: "Editor", color: "bg-blue-50 text-blue-700 border border-blue-200",    icon: "✏️", desc: "Can edit all posts & pages" },
  author: { label: "Author", color: "bg-amber-50 text-amber-700 border border-amber-200", icon: "🖊️", desc: "Can create & edit own posts" },
  viewer: { label: "Viewer", color: "bg-gray-100 text-gray-600 border border-gray-200",   icon: "👁️", desc: "Read-only access to admin" },
};

interface FormState {
  name: string;
  email: string;
  password: string;
  role: typeof ROLES[number];
  phone: string;
  avatar: string;
  is_active: boolean;
}

const emptyForm: FormState = {
  name: "", email: "", password: "", role: "editor", phone: "", avatar: "", is_active: true,
};

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
}

export default function UsersAdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<Meta>({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (roleFilter !== "all") params.set("role", roleFilter);
      params.set("per_page", "20");

      const res = await fetch(`${API_URL}/api/v1/cms/users?${params}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const json = await res.json();
      if (json.success) {
        setUsers(json.data);
        setMeta(json.meta);
      }
    } catch {
      /* network */
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, 300);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (u: User) => {
    setEditingId(u.id);
    setForm({
      name: u.name,
      email: u.email,
      password: "",
      role: u.role,
      phone: u.phone || "",
      avatar: u.avatar || "",
      is_active: u.is_active,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("aa_token");
      const url = editingId ? `${API_URL}/api/v1/cms/users/${editingId}` : `${API_URL}/api/v1/cms/users`;
      const method = editingId ? "PUT" : "POST";
      const body: Record<string, unknown> = {
        name: form.name,
        email: form.email,
        role: form.role,
        phone: form.phone || null,
        avatar: form.avatar || null,
        is_active: form.is_active,
      };
      if (form.password) body.password = form.password;

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.success) {
        showToast(editingId ? "User updated!" : "User created!");
        closeForm();
        fetchUsers();
      } else {
        const errs = json.errors ? Object.values(json.errors).flat().join(" ") : json.message;
        showToast(errs || "Failed to save.", "error");
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (u: User) => {
    setTogglingId(u.id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/users/${u.id}/toggle-status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const json = await res.json();
      if (json.success) {
        showToast(json.message);
        setUsers((prev) => prev.map((usr) => usr.id === u.id ? { ...usr, is_active: !usr.is_active } : usr));
      } else {
        showToast(json.message || "Failed.", "error");
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (u: User) => {
    if (!confirm(`Delete user "${u.name}" (${u.email})? This cannot be undone.`)) return;
    setDeletingId(u.id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/users/${u.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const json = await res.json();
      if (json.success) {
        showToast("User deleted.");
        setUsers((prev) => prev.filter((usr) => usr.id !== u.id));
        setMeta((m) => ({ ...m, total: m.total - 1 }));
      } else {
        showToast(json.message || "Failed.", "error");
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-semibold text-white
          ${toast.type === "success" ? "bg-emerald-500" : "bg-red-500"}`}>
          {toast.type === "success" ? "✓" : "✕"} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
            Access Control
          </span>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Users & Roles</h1>
          <p className="text-sm text-gray-500 mt-0.5">{meta.total} user{meta.total !== 1 ? "s" : ""} total</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-sm transition-colors"
        >
          <span className="text-base">＋</span>
          Add User
        </button>
      </div>

      {/* Role stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ROLES.map((role) => {
          const cfg = roleConfig[role];
          const count = users.filter((u) => u.role === role).length;
          return (
            <button
              key={role}
              onClick={() => setRoleFilter(roleFilter === role ? "all" : role)}
              className={`flex items-center gap-3 p-4 rounded-2xl border transition-all text-left
                ${roleFilter === role
                  ? "border-brand-400 bg-brand-50 dark:bg-brand-900/20 shadow-sm"
                  : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-gray-300"}`}
            >
              <span className="text-2xl">{cfg.icon}</span>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{cfg.label}s</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{count}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Form Panel */}
        {showForm && (
          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-brand-50/50">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    {editingId ? "Edit User" : "Add New User"}
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {editingId ? "Update user details & role" : "Invite a team member"}
                  </p>
                </div>
                <button onClick={closeForm} className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition">✕</button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Avatar preview */}
                <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-brand-100 flex items-center justify-center text-brand-700 font-bold shrink-0">
                    {form.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.avatar} alt="avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-base">{form.name ? initials(form.name) : "?"}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{form.name || "New User"}</p>
                    <p className="text-xs text-gray-400 truncate">{form.email || "email@example.com"}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-xs rounded-full ${roleConfig[form.role]?.color}`}>
                    {form.role}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input required type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Ahmed Mostafa"
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input required type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="ahmed@arabacademy.com"
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    {editingId ? "New Password (leave blank to keep current)" : "Password *"}
                  </label>
                  <input
                    type="password"
                    required={!editingId}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder={editingId ? "Leave blank to keep current" : "Min. 8 characters"}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map((role) => {
                      const cfg = roleConfig[role];
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, role }))}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all
                            ${form.role === role
                              ? "border-brand-400 bg-brand-50 dark:bg-brand-900/20"
                              : "border-gray-200 dark:border-gray-700 hover:border-gray-300"}`}
                        >
                          <span>{cfg.icon}</span>
                          <div>
                            <p className="text-xs font-bold text-gray-900 dark:text-white">{cfg.label}</p>
                            <p className="text-[10px] text-gray-400 leading-tight">{cfg.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Phone (optional)
                  </label>
                  <input type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+20 100 000 0000"
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Avatar URL (optional)
                  </label>
                  <input type="url" value={form.avatar} onChange={(e) => setForm((f) => ({ ...f, avatar: e.target.value }))}
                    placeholder="https://…"
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white" />
                </div>

                {/* Active toggle */}
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <div>
                    <p className="text-xs font-bold text-gray-700 dark:text-gray-300">Account Active</p>
                    <p className="text-xs text-gray-400">User can login to the admin</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, is_active: !f.is_active }))}
                    className={`relative w-10 h-5.5 rounded-full transition-colors ${form.is_active ? "bg-brand-500" : "bg-gray-300 dark:bg-gray-600"}`}
                    style={{ width: 40, height: 22 }}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-transform ${form.is_active ? "translate-x-4.5" : ""}`}
                      style={{ width: 18, height: 18, transform: form.is_active ? "translateX(18px)" : "translateX(0)" }} />
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button type="submit" disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 disabled:opacity-60 rounded-xl transition">
                    {saving ? (
                      <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                    ) : (
                      <>{editingId ? "💾 Update User" : "✓ Create User"}</>
                    )}
                  </button>
                  <button type="button" onClick={closeForm}
                    className="px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className={showForm ? "lg:col-span-8" : "lg:col-span-12"}>
          {/* Search bar */}
          <div className="mb-4 flex gap-3">
            <input
              type="text"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
            >
              <option value="all">All Roles</option>
              {ROLES.map((r) => <option key={r} value={r}>{roleConfig[r].label}</option>)}
            </select>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-20 text-gray-400">
                <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mr-3" />
                Loading users…
              </div>
            ) : users.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <span className="text-5xl mb-3">👥</span>
                <p className="font-medium text-gray-500">No users found</p>
                <button onClick={openCreate} className="mt-3 text-sm text-brand-500 hover:underline">
                  Create first user →
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                  <thead className="bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 uppercase border-b border-gray-100 dark:border-gray-700">
                    <tr>
                      <th className="px-6 py-4 font-semibold">User</th>
                      <th className="px-6 py-4 font-semibold">Role</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold">Joined</th>
                      <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full overflow-hidden bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-sm shrink-0">
                              {u.avatar ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                              ) : initials(u.name)}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 dark:text-white">{u.name}</p>
                              <p className="text-xs text-gray-400">{u.email}</p>
                              {u.phone && <p className="text-xs text-gray-400">{u.phone}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full ${roleConfig[u.role]?.color}`}>
                            <span>{roleConfig[u.role]?.icon}</span>
                            {roleConfig[u.role]?.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleToggle(u)}
                            disabled={togglingId === u.id}
                            title={u.is_active ? "Click to deactivate" : "Click to activate"}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full transition cursor-pointer
                              ${u.is_active
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                : "bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200"}`}
                          >
                            {togglingId === u.id ? "…" : u.is_active ? "● Active" : "○ Inactive"}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-500">
                          {u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEdit(u)}
                              className="px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded-lg transition"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(u)}
                              disabled={deletingId === u.id}
                              className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-40"
                            >
                              {deletingId === u.id ? "…" : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pagination */}
          {meta.last_page > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-500">
              Page {meta.current_page} of {meta.last_page} — {meta.total} users total
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
