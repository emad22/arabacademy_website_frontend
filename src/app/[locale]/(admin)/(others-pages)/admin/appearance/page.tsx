"use client";

import { useEffect, useState, useRef } from "react";
import { apiFetch } from "@/lib/apiFetch";
import Link from "next/link";

interface AppearanceSettings {
  primary_color: string;
  secondary_color: string;
  accent_gold_color: string;
  logo_light_url: string;
  logo_dark_url: string;
  favicon_url: string;
  header_signup_enabled: string;
  header_signup_text: string;
  header_signup_url: string;
  header_login_enabled: string;
  header_login_text: string;
  header_login_url: string;
  header_alpt_enabled: string;
  header_alpt_text: string;
  header_alpt_url: string;
  header_alpt_target: string;
  announcement_bar_enabled: string;
  announcement_bar_text: string;
  announcement_bar_url: string;
  announcement_bar_bg: string;
  font_family_heading: string;
  font_family_body: string;
}

interface MediaItem {
  id: number;
  file_name: string;
  url: string;
  mime_type: string;
  file_size: number;
  width?: number;
  height?: number;
}

const DEFAULT_SETTINGS: AppearanceSettings = {
  primary_color: "#9C2444",
  secondary_color: "#831C37",
  accent_gold_color: "#C59B27",
  logo_light_url: "/images/logo/logo.jpg",
  logo_dark_url: "/images/logo/logo-dark.jpg",
  favicon_url: "/favicon.ico",
  header_signup_enabled: "1",
  header_signup_text: "SIGN UP",
  header_signup_url: "/signup",
  header_login_enabled: "1",
  header_login_text: "LOGIN",
  header_login_url: "/signin",
  header_alpt_enabled: "1",
  header_alpt_text: "ALPT Login",
  header_alpt_url: "https://alpt.arabacademy.com",
  header_alpt_target: "_blank",
  announcement_bar_enabled: "1",
  announcement_bar_text: "🎓 Fall Arabic Immersion & Online Courses Open! Accredited 1-on-1 Native Instruction.",
  announcement_bar_url: "/courses",
  announcement_bar_bg: "#831C37",
  font_family_heading: "Playfair Display, serif",
  font_family_body: "Inter, sans-serif",
};

export default function AdminAppearancePage() {
  const [settings, setSettings] = useState<AppearanceSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Media Picker Modal State
  const [mediaPickerTarget, setMediaPickerTarget] = useState<"logo_light_url" | "logo_dark_url" | "favicon_url" | null>(null);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [uploadingDirect, setUploadingDirect] = useState(false);

  const directUploadRef = useRef<HTMLInputElement>(null);
  const [activeUploadTarget, setActiveUploadTarget] = useState<"logo_light_url" | "logo_dark_url" | "favicon_url" | null>(null);

  // Load current settings from backend
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const res = await apiFetch("/api/v1/cms/settings");
        const json = await res.json();
        if (json.success && json.data) {
          const d = json.data;
          setSettings((prev) => ({
            ...prev,
            primary_color: d.primary_color || prev.primary_color,
            secondary_color: d.secondary_color || prev.secondary_color,
            accent_gold_color: d.accent_gold_color || prev.accent_gold_color,
            logo_light_url: d.logo_light_url || prev.logo_light_url,
            logo_dark_url: d.logo_dark_url || prev.logo_dark_url,
            favicon_url: d.favicon_url || prev.favicon_url,

            header_signup_enabled: d.header_signup_enabled !== undefined ? String(d.header_signup_enabled) : prev.header_signup_enabled,
            header_signup_text: d.header_signup_text || d.header_cta_primary_text || prev.header_signup_text,
            header_signup_url: d.header_signup_url || d.header_cta_primary_url || prev.header_signup_url,

            header_login_enabled: d.header_login_enabled !== undefined ? String(d.header_login_enabled) : prev.header_login_enabled,
            header_login_text: d.header_login_text || d.header_cta_secondary_text || prev.header_login_text,
            header_login_url: d.header_login_url || d.header_cta_secondary_url || prev.header_login_url,

            header_alpt_enabled: d.header_alpt_enabled !== undefined ? String(d.header_alpt_enabled) : prev.header_alpt_enabled,
            header_alpt_text: d.header_alpt_text || prev.header_alpt_text,
            header_alpt_url: d.header_alpt_url || d.alpt_login_url || d.alpt_button_url || prev.header_alpt_url,
            header_alpt_target: d.header_alpt_target || prev.header_alpt_target,

            announcement_bar_enabled: d.announcement_bar_enabled !== undefined ? String(d.announcement_bar_enabled) : prev.announcement_bar_enabled,
            announcement_bar_text: d.announcement_bar_text || prev.announcement_bar_text,
            announcement_bar_url: d.announcement_bar_url || prev.announcement_bar_url,
            announcement_bar_bg: d.announcement_bar_bg || prev.announcement_bar_bg,
          }));
        }
      } catch {
        // use defaults
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await apiFetch("/api/v1/cms/settings", {
        method: "POST",
        body: JSON.stringify({
          group: "appearance",
          settings: {
            ...settings,
            alpt_login_url: settings.header_alpt_url,
            header_cta_primary_text: settings.header_signup_text,
            header_cta_primary_url: settings.header_signup_url,
            header_cta_secondary_text: settings.header_login_text,
            header_cta_secondary_url: settings.header_login_url,
          },
        }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMessage({
          type: "success",
          text: "Appearance, theme colors, logos, and action buttons saved successfully!",
        });
      } else {
        setStatusMessage({
          type: "error",
          text: json.message || "Failed to save settings.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Could not reach backend API server. Verify Laravel backend is running.",
      });
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: keyof AppearanceSettings, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  // Open Media Picker
  const handleOpenMediaPicker = async (target: "logo_light_url" | "logo_dark_url" | "favicon_url") => {
    setMediaPickerTarget(target);
    setLoadingMedia(true);
    try {
      const res = await apiFetch("/api/v1/cms/media?per_page=50");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setMediaItems(json.data);
      }
    } catch {
      console.error("Could not fetch media items");
    } finally {
      setLoadingMedia(false);
    }
  };

  // Direct Upload from PC for a specific field
  const handleTriggerDirectUpload = (target: "logo_light_url" | "logo_dark_url" | "favicon_url") => {
    setActiveUploadTarget(target);
    directUploadRef.current?.click();
  };

  const handleDirectFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeUploadTarget) return;

    setUploadingDirect(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "branding");
    formData.append("title", file.name.replace(/\.[^/.]+$/, ""));

    try {
      const res = await apiFetch("/api/v1/cms/media/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (json.success && json.data) {
        updateField(activeUploadTarget, json.data.url);
        setStatusMessage({
          type: "success",
          text: `Image (${file.name}) uploaded and set successfully! Remember to click "Save Appearance" to save.`,
        });
      } else {
        alert(json.message || "Failed to upload image.");
      }
    } catch {
      alert("Error uploading image to server.");
    } finally {
      setUploadingDirect(false);
      if (directUploadRef.current) directUploadRef.current.value = "";
    }
  };

  // Color Presets for Arab Academy
  const colorPresets = [
    { name: "Royal Maroon", primary: "#9C2444", secondary: "#831C37" },
    { name: "Deep Crimson", primary: "#8A1538", secondary: "#5D0E26" },
    { name: "Academic Navy", primary: "#1B365D", secondary: "#0F2042" },
    { name: "Emerald Islamic", primary: "#0D6938", secondary: "#064624" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Hidden file input for direct uploads */}
      <input
        type="file"
        ref={directUploadRef}
        accept="image/*,.ico,.svg"
        className="hidden"
        onChange={handleDirectFileChosen}
      />

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 mb-1">
            <span>Website Management</span>
            <span>&bull;</span>
            <span>Appearance & Branding</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Site Appearance & Header Theme
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Customize Arab Academy visual identity, brand colors, Logos, Favicon, Header Action Buttons, and announcement bar.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/media"
            className="px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors shadow-xs dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 flex items-center gap-1.5"
          >
            <span>🖼️</span>
            <span>Media Library</span>
          </Link>
          <Link
            href="/admin/menus"
            className="px-3.5 py-2 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
          >
            <span>🔗</span>
            <span>Manage Navigation Menus</span>
          </Link>
          <button
            onClick={handleSave}
            disabled={saving || loading || uploadingDirect}
            className="px-5 py-2 text-xs font-bold text-white uppercase tracking-wider bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            {saving ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Saving...
              </>
            ) : (
              "Save Appearance"
            )}
          </button>
        </div>
      </div>

      {/* Status Alert */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl text-sm font-medium border flex items-center justify-between animate-in fade-in duration-200 ${
            statusMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{statusMessage.type === "success" ? "✓" : "⚠️"}</span>
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-xs opacity-60 hover:opacity-100">
            &times;
          </button>
        </div>
      )}

      {/* LIVE HEADER & THEME PREVIEW */}
      <div className="bg-gray-900 rounded-2xl p-5 text-white shadow-md border border-gray-800">
        <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
              Live Theme & Appearance Preview
            </span>
          </div>
          <span className="text-xs text-gray-400">
            Reflects Logo changes, color palettes, and buttons in real time
          </span>
        </div>

        {/* Announcement Bar Preview */}
        {settings.announcement_bar_enabled === "1" && (
          <div
            style={{ backgroundColor: settings.announcement_bar_bg || settings.secondary_color }}
            className="text-white text-xs py-2 px-4 text-center rounded-t-xl font-medium tracking-wide flex items-center justify-center gap-2"
          >
            <span>{settings.announcement_bar_text}</span>
            <span className="underline opacity-90 cursor-pointer font-semibold text-[11px]">
              Learn More &rarr;
            </span>
          </div>
        )}

        {/* Public Header Preview */}
        <div
          className={`bg-white px-6 py-4 shadow-xl border border-gray-100 text-gray-900 flex items-center justify-between ${
            settings.announcement_bar_enabled === "1" ? "rounded-b-xl" : "rounded-xl"
          }`}
        >
          {/* Logo Preview */}
          <div className="flex items-center gap-3">
            {settings.logo_light_url ? (
              <img
                src={settings.logo_light_url}
                alt="Logo Preview"
                className="h-10 max-w-[200px] object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            ) : null}
            <span
              style={{ color: settings.primary_color }}
              className="text-xl font-extrabold tracking-tight font-serif"
            >
              Arab<span style={{ color: settings.secondary_color }}>Academy</span>
            </span>
          </div>

          {/* Sample Links */}
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-700">
            <span className="hover:text-brand-600 cursor-pointer">How it Works</span>
            <span className="hover:text-brand-600 cursor-pointer flex items-center gap-1">
              Courses ▾
            </span>
            <span className="hover:text-brand-600 cursor-pointer">Pricing</span>
            <span className="hover:text-brand-600 cursor-pointer">Arabic In Cairo</span>
            <span className="hover:text-brand-600 cursor-pointer">Resources</span>
            <span className="hover:text-brand-600 cursor-pointer">Contact</span>
          </div>

          {/* Dynamic CTA Buttons Preview */}
          <div className="flex items-center gap-3">
            {settings.header_alpt_enabled === "1" && (
              <span className="hidden lg:inline-block text-xs font-semibold px-2.5 py-1 rounded bg-amber-50 text-amber-900 border border-amber-200">
                {settings.header_alpt_text}
              </span>
            )}
            {settings.header_login_enabled === "1" && (
              <span className="px-3 py-1.5 text-xs font-semibold text-gray-700 hover:text-gray-900 cursor-pointer">
                {settings.header_login_text}
              </span>
            )}
            {settings.header_signup_enabled === "1" && (
              <button
                style={{ backgroundColor: settings.primary_color }}
                className="px-4 py-2 text-xs font-bold text-white rounded-lg shadow-sm hover:opacity-95 transition-opacity"
              >
                {settings.header_signup_text}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* BRAND LOGOS & MEDIA ASSETS CONTROLLER */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base">🖼️</span>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Brand Logos & Media Assets
              </h3>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Upload a new logo directly or choose from Media Library. Applied live across the site.
            </p>
          </div>
          <Link
            href="/admin/media"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 bg-brand-50 px-3 py-1.5 rounded-lg border border-brand-200 self-start sm:self-auto"
          >
            Open Media Library &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 1. Light Mode Logo */}
          <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 dark:text-white">
                Main Header Logo (Light)
              </span>
            </div>

            {/* Thumbnail Preview */}
            <div className="h-24 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center p-3 relative overflow-hidden">
              {settings.logo_light_url ? (
                <img
                  src={settings.logo_light_url}
                  alt="Light Logo"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-xs text-gray-400">No logo selected</span>
              )}
            </div>

            {/* URL Input */}
            <div>
              <input
                type="text"
                value={settings.logo_light_url}
                onChange={(e) => updateField("logo_light_url", e.target.value)}
                placeholder="/images/logo/logo.svg"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleOpenMediaPicker("logo_light_url")}
                className="py-1.5 px-2 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 border border-brand-200 dark:border-brand-900 rounded-lg text-center transition-colors"
              >
                🖼️ Choose from Library
              </button>
              <button
                type="button"
                onClick={() => handleTriggerDirectUpload("logo_light_url")}
                className="py-1.5 px-2 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 rounded-lg text-center transition-colors"
              >
                ⬆️ Upload from Computer
              </button>
            </div>
          </div>

          {/* 2. Dark Mode Logo */}
          <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 dark:text-white">
                Dark Theme Logo
              </span>
            </div>

            {/* Thumbnail Preview on dark bg */}
            <div className="h-24 bg-gray-900 rounded-lg border border-gray-700 flex items-center justify-center p-3 relative overflow-hidden">
              {settings.logo_dark_url ? (
                <img
                  src={settings.logo_dark_url}
                  alt="Dark Logo"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-xs text-gray-500">No dark logo selected</span>
              )}
            </div>

            {/* URL Input */}
            <div>
              <input
                type="text"
                value={settings.logo_dark_url}
                onChange={(e) => updateField("logo_dark_url", e.target.value)}
                placeholder="/images/logo/logo-dark.svg"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleOpenMediaPicker("logo_dark_url")}
                className="py-1.5 px-2 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 border border-brand-200 dark:border-brand-900 rounded-lg text-center transition-colors"
              >
                🖼️ Choose from Library
              </button>
              <button
                type="button"
                onClick={() => handleTriggerDirectUpload("logo_dark_url")}
                className="py-1.5 px-2 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 rounded-lg text-center transition-colors"
              >
                ⬆️ Upload from Computer
              </button>
            </div>
          </div>

          {/* 3. Favicon */}
          <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 dark:text-white">
                Browser Favicon Icon
              </span>
            </div>

            {/* Thumbnail Preview */}
            <div className="h-24 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center p-3 relative overflow-hidden">
              {settings.favicon_url ? (
                <div className="flex flex-col items-center gap-1">
                  <img
                    src={settings.favicon_url}
                    alt="Favicon"
                    className="w-8 h-8 object-contain"
                  />
                  <span className="text-[10px] text-gray-400">32x32 / 64x64</span>
                </div>
              ) : (
                <span className="text-xs text-gray-400">No favicon set</span>
              )}
            </div>

            {/* URL Input */}
            <div>
              <input
                type="text"
                value={settings.favicon_url}
                onChange={(e) => updateField("favicon_url", e.target.value)}
                placeholder="/favicon.ico"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleOpenMediaPicker("favicon_url")}
                className="py-1.5 px-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-900 rounded-lg text-center transition-colors"
              >
                🖼️ Choose from Library
              </button>
              <button
                type="button"
                onClick={() => handleTriggerDirectUpload("favicon_url")}
                className="py-1.5 px-2 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 rounded-lg text-center transition-colors"
              >
                ⬆️ Upload from Computer
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* HEADER ACTION BUTTONS CONTROLLER (SIGN UP / LOGIN / ALPT) */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-brand-200 dark:border-brand-900/60 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base">🔘</span>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Header Action Buttons (CTAs)
              </h3>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Full control over header CTA buttons, labels, and target URLs (Sign Up, Login, ALPT Test).
            </p>
          </div>
          <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200">
            Changes update live in preview and public site
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* 1. Sign Up Button */}
          <div className={`p-4 rounded-xl border transition-all ${
            settings.header_signup_enabled === "1"
              ? "bg-brand-50/30 border-brand-200 dark:bg-brand-950/20 dark:border-brand-900/50"
              : "bg-gray-50 border-gray-200 opacity-60 dark:bg-gray-800/40 dark:border-gray-800"
          }`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
                Sign Up Button
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.header_signup_enabled === "1"}
                  onChange={(e) => updateField("header_signup_enabled", e.target.checked ? "1" : "0")}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-600"></div>
              </label>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Button Label:
                </label>
                <input
                  type="text"
                  value={settings.header_signup_text}
                  onChange={(e) => updateField("header_signup_text", e.target.value)}
                  placeholder="Sign Up"
                  className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-medium"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Destination URL:
                </label>
                <input
                  type="text"
                  value={settings.header_signup_url}
                  onChange={(e) => updateField("header_signup_url", e.target.value)}
                  placeholder="/signup"
                  className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 font-mono text-xs text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>
          </div>

          {/* 2. Login Button */}
          <div className={`p-4 rounded-xl border transition-all ${
            settings.header_login_enabled === "1"
              ? "bg-brand-50/30 border-brand-200 dark:bg-brand-950/20 dark:border-brand-900/50"
              : "bg-gray-50 border-gray-200 opacity-60 dark:bg-gray-800/40 dark:border-gray-800"
          }`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                Login Button
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.header_login_enabled === "1"}
                  onChange={(e) => updateField("header_login_enabled", e.target.checked ? "1" : "0")}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-600"></div>
              </label>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Button Label:
                </label>
                <input
                  type="text"
                  value={settings.header_login_text}
                  onChange={(e) => updateField("header_login_text", e.target.value)}
                  placeholder="Login"
                  className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-medium"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Destination URL:
                </label>
                <input
                  type="text"
                  value={settings.header_login_url}
                  onChange={(e) => updateField("header_login_url", e.target.value)}
                  placeholder="/signin"
                  className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 font-mono text-xs text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>
          </div>

          {/* 3. ALPT Button */}
          <div className={`p-4 rounded-xl border transition-all ${
            settings.header_alpt_enabled === "1"
              ? "bg-amber-50/40 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/50"
              : "bg-gray-50 border-gray-200 opacity-60 dark:bg-gray-800/40 dark:border-gray-800"
          }`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                ALPT Placement Test Button
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.header_alpt_enabled === "1"}
                  onChange={(e) => updateField("header_alpt_enabled", e.target.checked ? "1" : "0")}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Button Label:
                </label>
                <input
                  type="text"
                  value={settings.header_alpt_text}
                  onChange={(e) => updateField("header_alpt_text", e.target.value)}
                  placeholder="ALPT Login"
                  className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-medium"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Destination URL:
                </label>
                <input
                  type="text"
                  value={settings.header_alpt_url}
                  onChange={(e) => updateField("header_alpt_url", e.target.value)}
                  placeholder="https://alpt.arabacademy.com"
                  className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 font-mono text-xs text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Brand Colors & Palette */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-xs space-y-4">
          <div className="pb-3 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
              Brand Colors & Palettes
            </h3>
            <p className="text-xs text-gray-500">
              The primary and secondary colors used across headers, buttons, accents, and links.
            </p>
          </div>

          {/* Presets */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
              Arab Academy Recommended Presets:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {colorPresets.map((preset, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => {
                    updateField("primary_color", preset.primary);
                    updateField("secondary_color", preset.secondary);
                  }}
                  className="flex items-center gap-2 p-2 border border-gray-200 rounded-lg hover:border-brand-500 text-left transition-all bg-gray-50 dark:bg-gray-800"
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white shadow-xs"
                    style={{ backgroundColor: preset.primary }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-white shadow-xs -ml-2"
                    style={{ backgroundColor: preset.secondary }}
                  />
                  <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                    {preset.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Primary Brand Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.primary_color}
                  onChange={(e) => updateField("primary_color", e.target.value)}
                  className="w-9 h-9 p-0.5 rounded-lg border border-gray-200 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={settings.primary_color}
                  onChange={(e) => updateField("primary_color", e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-200 rounded-lg uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Secondary Brand Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.secondary_color}
                  onChange={(e) => updateField("secondary_color", e.target.value)}
                  className="w-9 h-9 p-0.5 rounded-lg border border-gray-200 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={settings.secondary_color}
                  onChange={(e) => updateField("secondary_color", e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-200 rounded-lg uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Accent Gold Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.accent_gold_color}
                  onChange={(e) => updateField("accent_gold_color", e.target.value)}
                  className="w-9 h-9 p-0.5 rounded-lg border border-gray-200 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={settings.accent_gold_color}
                  onChange={(e) => updateField("accent_gold_color", e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-200 rounded-lg uppercase"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Top Announcement Bar */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Top Announcement Bar
              </h3>
              <p className="text-xs text-gray-500">
                Display alert ribbon above header for enrollment deadlines and special offers.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.announcement_bar_enabled === "1"}
                onChange={(e) => updateField("announcement_bar_enabled", e.target.checked ? "1" : "0")}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Banner Message Text:
            </label>
            <input
              type="text"
              value={settings.announcement_bar_text}
              onChange={(e) => updateField("announcement_bar_text", e.target.value)}
              placeholder="e.g. 🎓 Fall Arabic Immersion & Online Courses Open!"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Banner Destination URL:
              </label>
              <input
                type="text"
                value={settings.announcement_bar_url}
                onChange={(e) => updateField("announcement_bar_url", e.target.value)}
                placeholder="/courses"
                className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Banner Background Color:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.announcement_bar_bg}
                  onChange={(e) => updateField("announcement_bar_bg", e.target.value)}
                  className="w-9 h-9 p-0.5 rounded-lg border border-gray-200 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={settings.announcement_bar_bg}
                  onChange={(e) => updateField("announcement_bar_bg", e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-200 rounded-lg uppercase"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Media Picker Modal */}
      {mediaPickerTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 max-w-3xl w-full shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Choose Image from Media Library
                </h3>
                <p className="text-xs text-gray-500">
                  Click any image to select as {mediaPickerTarget === "logo_light_url" ? "Header Logo" : mediaPickerTarget === "logo_dark_url" ? "Dark Theme Logo" : "Favicon"}.
                </p>
              </div>
              <button
                onClick={() => setMediaPickerTarget(null)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            {loadingMedia ? (
              <div className="py-20 text-center text-sm text-gray-400">
                Loading images from Media Library...
              </div>
            ) : mediaItems.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-gray-200 rounded-xl space-y-3">
                <div className="text-3xl">🖼️</div>
                <div className="text-sm font-semibold text-gray-600">
                  No images found in Media Library.
                </div>
                <Link
                  href="/admin/media"
                  className="inline-block px-4 py-2 text-xs font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-xl"
                >
                  Go to Media Library &rarr;
                </Link>
              </div>
            ) : (
              <div className="overflow-y-auto flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 p-1">
                {mediaItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      updateField(mediaPickerTarget, item.url);
                      setMediaPickerTarget(null);
                      setStatusMessage({
                        type: "success",
                        text: `Selected (${item.file_name})! Click "Save Appearance" to save.`,
                      });
                    }}
                    className="group border border-gray-200 dark:border-gray-700 hover:border-brand-500 rounded-xl p-2.5 cursor-pointer bg-gray-50 dark:bg-gray-800 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div className="h-28 flex items-center justify-center bg-white dark:bg-gray-900 rounded-lg p-2 border border-gray-100 dark:border-gray-800 overflow-hidden">
                      <img
                        src={item.url}
                        alt={item.file_name}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="pt-2 text-[11px] font-semibold text-gray-800 dark:text-gray-200 truncate" title={item.file_name}>
                      {item.file_name}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center">
              <Link
                href="/admin/media"
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                + Upload New Images in Media Library &rarr;
              </Link>
              <button
                type="button"
                onClick={() => setMediaPickerTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
