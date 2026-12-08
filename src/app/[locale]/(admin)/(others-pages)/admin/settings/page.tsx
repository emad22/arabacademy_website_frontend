"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";

type SettingsTab =
  | "identity"
  | "contact"
  | "appointmentPlus"
  | "amazonPayment"
  | "alptClassroom"
  | "seoSocial"
  | "emailSmtp";

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("identity");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Show/Hide Secrets
  const [showApSecret, setShowApSecret] = useState(false);
  const [showApsRequestPhrase, setShowApsRequestPhrase] = useState(false);
  const [showApsResponsePhrase, setShowApsResponsePhrase] = useState(false);
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    // 1. Identity & Branding
    site_name: "Arab Academy",
    site_tagline: "The trusted way to learn Arabic",
    site_description:
      "The premier institution for accredited Arabic language education online and at our historic Cairo campus since 1993.",
    primary_color: "#9C2444",
    secondary_color: "#831C37",
    logo_light_url: "/images/logo/logo.jpg",
    logo_dark_url: "/images/logo/logo-dark.jpg",
    favicon_url: "/favicon.ico",
    default_language: "en",
    timezone: "Africa/Cairo (UTC+3)",
    date_format: "YYYY-MM-DD",

    // 2. Campus & Contact
    cairo_campus_address: "Building 8, Street 15, Garden City, Cairo, Egypt",
    cairo_campus_landmarks: "Near the British & US Embassies, Garden City Metro",
    usa_office_address: "Arab Academy US Inquiries, Washington, D.C.",
    contact_phone: "+20 2 2792 4890",
    toll_free_phone: "+1 (800) 555-ARAB",
    whatsapp_number: "+20 100 234 5678",
    contact_email: "info@arabacademy.com",
    admissions_email: "admissions@arabacademy.com",
    support_email: "support@arabacademy.com",
    working_hours_text:
      "Sunday to Thursday: 9:00 AM – 6:00 PM (Cairo Time) | Online 24/7",
    google_maps_embed:
      "https://maps.google.com/maps?q=Garden%20City,%20Cairo&t=&z=15&ie=UTF8&iwloc=&output=embed",

    // 3. AppointmentPlus Integration
    ap_enabled: true,
    ap_api_url: "https://ws.appointment-plus.com",
    ap_client_id: "arabacademy_live",
    ap_site_id: "c53x8729",
    ap_api_key: "ap_key_98a76f23b1904e578cda",
    ap_webhook_secret: "whsec_aa_appointment_plus_live_v2",
    ap_sync_frequency: "hourly",
    ap_slot_cache_minutes: "15",
    ap_auto_teacher_sync: true,

    // 4. Amazon Payment Services (APS / PayFort)
    aps_enabled: true,
    aps_environment: "sandbox", // sandbox or production
    aps_merchant_id: "aa_aps_merchant_01",
    aps_access_code: "acc_code_live_7894",
    aps_sha_request_phrase: "PASS_req_998124_secret_sha256",
    aps_sha_response_phrase: "PASS_res_998124_secret_sha256",
    aps_sha_type: "SHA-256",
    aps_currency: "USD",
    aps_allow_installments: true,
    aps_allow_apple_pay: true,
    aps_return_url: "http://127.0.0.1:8000/api/v1/payments/aps/callback",

    // 5. ALPT & Virtual Classrooms
    alpt_portal_url: "https://alpt.arabacademy.com",
    alpt_api_key: "alpt_live_exam_suite_token",
    alpt_sso_secret: "sso_aa_alpt_exchange_key",
    classroom_provider: "zoom", // zoom, meet, teams
    zoom_account_id: "zoom_acc_arabacademy",
    zoom_client_id: "zoom_cid_live_44901",
    zoom_client_secret: "••••••••••••••••••••••••",

    // 6. SEO & Social Media
    seo_meta_title:
      "Arab Academy | Learn Arabic Online - Kids, Teens & Adults",
    seo_meta_description:
      "Accredited Arabic courses online 24/7 and in Cairo. Live 1-on-1 native tutors, Modern Standard & Egyptian dialects, and official ALPT certification.",
    seo_meta_keywords:
      "learn arabic online, arabic courses, egyptian colloquial, modern standard arabic, cairo immersion, ALPT arabic test",
    og_image_url: "/images/hero/hero-student.png",
    ga4_measurement_id: "G-AAB762901K",
    gtm_container_id: "GTM-AA55910",
    facebook_pixel_id: "982341908271",
    facebook_url: "https://facebook.com/arabacademy",
    twitter_url: "https://twitter.com/arabacademy",
    instagram_url: "https://instagram.com/arabacademy",
    youtube_url: "https://youtube.com/c/arabacademy",
    linkedin_url: "https://linkedin.com/company/arab-academy",

    // 7. Email & SMTP
    mail_driver: "smtp",
    smtp_host: "smtp.mailgun.org",
    smtp_port: "587",
    smtp_encryption: "tls",
    smtp_username: "postmaster@mg.arabacademy.com",
    smtp_password: "smtp_pass_live_secret",
    mail_from_name: "Arab Academy Admissions",
    mail_from_email: "admissions@arabacademy.com",
    notify_admin_on_booking: true,
    notify_student_reminder: true,
    send_payment_receipt: true,
  });

  // Fetch settings from API (authenticated)
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const res = await apiFetch("/api/v1/cms/settings");
        const json = await res.json();
        if (json.success && json.data) {
          setFormData((prev) => ({
            ...prev,
            ...json.data,
          }));
        }
      } catch {
        // Fallback to rich pre-filled defaults on network error
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (
    key: string,
    value: string | boolean | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    try {
      const res = await apiFetch("/api/v1/cms/settings", {
        method: "POST",
        body: JSON.stringify({ settings: formData }),
        headers: { "Content-Type": "application/json" },
      });

      const json = await res.json();
      if (res.status === 401 || res.status === 403) {
        setStatusMessage({ type: "error", text: "Authentication error. Please sign in again." });
        return;
      }
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to save settings.");
      }

      setStatusMessage({
        type: "success",
        text: "✅ Website configuration & integrations saved to database successfully!",
      });
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err.message || "Failed to save. Please check your connection.",
      });
      setTimeout(() => setStatusMessage(null), 5000);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "identity", label: "Brand & Identity", icon: "🏛️" },
    { id: "contact", label: "Campus & Contact", icon: "📍" },
    { id: "appointmentPlus", label: "AppointmentPlus API", icon: "📅" },
    { id: "amazonPayment", label: "Amazon Payment (APS)", icon: "💳" },
    { id: "alptClassroom", label: "ALPT & Classrooms", icon: "🎓" },
    { id: "seoSocial", label: "SEO & Social Media", icon: "🔍" },
    { id: "emailSmtp", label: "Email & Notifications", icon: "📧" },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Top Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-200 pb-5 dark:border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="text-xs font-bold text-brand-600 uppercase tracking-widest">
              Arab Academy Global Configuration
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1 dark:text-white">
            Website & Integration Settings
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage branding, campus addresses, Amazon Payment Services, AppointmentPlus API, and SEO metadata.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white uppercase tracking-wider bg-brand-500 hover:bg-brand-600 rounded-xl shadow-md shadow-brand-500/20 transition-all cursor-pointer"
          >
            {saving ? (
              <>
                <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                Saving...
              </>
            ) : (
              <>
                <span>💾</span> Save All Settings
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success / Error Notification */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl text-sm font-medium border flex items-center justify-between animate-in fade-in duration-200 ${
            statusMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300"
              : "bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300"
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{statusMessage.type === "success" ? "✅" : "⚠️"}</span>
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-xs underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Settings Layout: Left Tabs + Right Content Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Navigation Tabs Bar */}
        <div className="lg:col-span-3 space-y-1.5 bg-white p-2 rounded-2xl border border-gray-200 shadow-xs dark:bg-gray-900 dark:border-gray-800 sticky top-24">
          <div className="px-3 py-2 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
            Configuration Modules
          </div>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as SettingsTab)}
              className={`w-full flex items-center gap-3 px-3.5 py-3 text-xs font-semibold rounded-xl text-left transition-all ${
                activeTab === tab.id
                  ? "bg-brand-500 text-white shadow-sm shadow-brand-500/30"
                  : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
              }`}
            >
              <span className="text-base">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content Panels */}
        <div className="lg:col-span-9 bg-white rounded-2xl border border-gray-200 shadow-xs p-6 sm:p-8 dark:bg-gray-900 dark:border-gray-800">
          <form onSubmit={handleSave} className="space-y-8">
            {/* ======================================================== */}
            {/* 1. Brand & Identity Tab                                  */}
            {/* ======================================================== */}
            {activeTab === "identity" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    🏛️ Brand Identity & Global Visuals
                  </h2>
                  <p className="text-xs text-gray-500">
                    Control academy brand names, logos, color codes, and time conventions.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Website Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.site_name}
                      onChange={(e) => handleChange("site_name", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-brand-500 dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Tagline / Official Slogan
                    </label>
                    <input
                      type="text"
                      value={formData.site_tagline}
                      onChange={(e) => handleChange("site_tagline", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-brand-500 dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                    Academy Bio / Mission Statement
                  </label>
                  <textarea
                    rows={3}
                    value={formData.site_description}
                    onChange={(e) => handleChange("site_description", e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-brand-500 dark:bg-gray-800 dark:border-gray-700"
                  />
                </div>

                {/* Logos Preview & URLs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                  <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 space-y-2 dark:bg-gray-800/40 dark:border-gray-700">
                    <label className="block text-xs font-bold text-gray-700 uppercase dark:text-gray-300">
                      Light Mode Logo (Public Header)
                    </label>
                    <div className="h-14 bg-white rounded-lg border border-gray-200 flex items-center justify-center p-2">
                      <img src={formData.logo_light_url} alt="Logo Light" className="max-h-10 w-auto" />
                    </div>
                    <input
                      type="text"
                      value={formData.logo_light_url}
                      onChange={(e) => handleChange("logo_light_url", e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-gray-200 rounded-lg dark:bg-gray-800"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-gray-200 bg-gray-900 text-white space-y-2">
                    <label className="block text-xs font-bold uppercase text-gray-300">
                      Dark Mode Logo (Dark Theme / Footer)
                    </label>
                    <div className="h-14 bg-gray-950 rounded-lg border border-gray-800 flex items-center justify-center p-2">
                      <img src={formData.logo_dark_url} alt="Logo Dark" className="max-h-10 w-auto" />
                    </div>
                    <input
                      type="text"
                      value={formData.logo_dark_url}
                      onChange={(e) => handleChange("logo_dark_url", e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-gray-700 rounded-lg bg-gray-800 text-gray-200"
                    />
                  </div>
                </div>

                {/* Colors & Conventions */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Primary Burgundy Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formData.primary_color}
                        onChange={(e) => handleChange("primary_color", e.target.value)}
                        className="w-10 h-10 p-1 rounded-lg border border-gray-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={formData.primary_color}
                        onChange={(e) => handleChange("primary_color", e.target.value)}
                        className="flex-1 px-3 py-2 text-xs font-mono uppercase border border-gray-200 rounded-lg dark:bg-gray-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Default Timezone
                    </label>
                    <select
                      value={formData.timezone}
                      onChange={(e) => handleChange("timezone", e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    >
                      <option value="Africa/Cairo (UTC+3)">Africa/Cairo (UTC+3)</option>
                      <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
                      <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
                      <option value="Asia/Riyadh (UTC+3)">Asia/Riyadh (UTC+3)</option>
                      <option value="Asia/Dubai (UTC+4)">Asia/Dubai (UTC+4)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Primary Language
                    </label>
                    <select
                      value={formData.default_language}
                      onChange={(e) => handleChange("default_language", e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    >
                      <option value="en">English (Primary)</option>
                      <option value="ar">Arabic (Arabic)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 2. Campus & Contact Tab                                  */}
            {/* ======================================================== */}
            {activeTab === "contact" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    📍 Cairo Campus & International Offices
                  </h2>
                  <p className="text-xs text-gray-500">
                    Physical campus address in Garden City, hotlines, WhatsApp, and Google Maps integration.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Cairo Immersion Campus Address
                    </label>
                    <input
                      type="text"
                      value={formData.cairo_campus_address}
                      onChange={(e) => handleChange("cairo_campus_address", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Landmarks / Directions
                    </label>
                    <input
                      type="text"
                      value={formData.cairo_campus_landmarks}
                      onChange={(e) => handleChange("cairo_campus_landmarks", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Main Cairo Telephone
                    </label>
                    <input
                      type="text"
                      value={formData.contact_phone}
                      onChange={(e) => handleChange("contact_phone", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      US Toll-Free Hotline
                    </label>
                    <input
                      type="text"
                      value={formData.toll_free_phone}
                      onChange={(e) => handleChange("toll_free_phone", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      WhatsApp Business Line
                    </label>
                    <input
                      type="text"
                      value={formData.whatsapp_number}
                      onChange={(e) => handleChange("whatsapp_number", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      General Admissions Email
                    </label>
                    <input
                      type="email"
                      value={formData.admissions_email}
                      onChange={(e) => handleChange("admissions_email", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Student Support Email
                    </label>
                    <input
                      type="email"
                      value={formData.support_email}
                      onChange={(e) => handleChange("support_email", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                    Official Working Hours (Display on Website & Footer)
                  </label>
                  <input
                    type="text"
                    value={formData.working_hours_text}
                    onChange={(e) => handleChange("working_hours_text", e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                    Google Maps Embed Frame URL
                  </label>
                  <input
                    type="text"
                    value={formData.google_maps_embed}
                    onChange={(e) => handleChange("google_maps_embed", e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-mono border border-gray-200 rounded-xl dark:bg-gray-800 dark:border-gray-700"
                  />
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 3. AppointmentPlus Tab                                   */}
            {/* ======================================================== */}
            {activeTab === "appointmentPlus" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-gray-100 pb-4 flex items-center justify-between dark:border-gray-800">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      📅 AppointmentPlus Scheduler API Integration
                    </h2>
                    <p className="text-xs text-gray-500">
                      Credentials connecting Arab Academy to AppointmentPlus for teacher calendars, slots & bookings.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    API Linked
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-800">
                  💡 <strong>AppointmentPlus Architecture:</strong> This integration pulls teachers, working hours, and real-time appointment slots directly into the unified dashboard calendar.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      AP Endpoint URL
                    </label>
                    <input
                      type="text"
                      value={formData.ap_api_url}
                      onChange={(e) => handleChange("ap_api_url", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      AP Client ID / Account Name
                    </label>
                    <input
                      type="text"
                      value={formData.ap_client_id}
                      onChange={(e) => handleChange("ap_client_id", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      AP Site ID
                    </label>
                    <input
                      type="text"
                      value={formData.ap_site_id}
                      onChange={(e) => handleChange("ap_site_id", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      AP API Access Token
                    </label>
                    <div className="relative">
                      <input
                        type={showApSecret ? "text" : "password"}
                        value={formData.ap_api_key}
                        onChange={(e) => handleChange("ap_api_key", e.target.value)}
                        autoComplete="off"
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApSecret(!showApSecret)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700"
                      >
                        {showApSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      AP Webhook Secret
                    </label>
                    <input
                      type="text"
                      value={formData.ap_webhook_secret}
                      onChange={(e) => handleChange("ap_webhook_secret", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Background Sync Frequency
                    </label>
                    <select
                      value={formData.ap_sync_frequency}
                      onChange={(e) => handleChange("ap_sync_frequency", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                    >
                      <option value="realtime">Real-time Webhooks</option>
                      <option value="15m">Every 15 Minutes</option>
                      <option value="hourly">Hourly (Recommended)</option>
                      <option value="daily">Daily Midnight</option>
                      <option value="manual">Manual Trigger Only</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Slot Cache Lifetime (Minutes)
                    </label>
                    <input
                      type="number"
                      value={formData.ap_slot_cache_minutes}
                      onChange={(e) => handleChange("ap_slot_cache_minutes", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 4. Amazon Payment Services (APS)                         */}
            {/* ======================================================== */}
            {activeTab === "amazonPayment" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-gray-100 pb-4 flex items-center justify-between dark:border-gray-800">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      💳 Amazon Payment Services (APS / PayFort)
                    </h2>
                    <p className="text-xs text-gray-500">
                      Official payment gateway for credit cards, Apple Pay, Mada, Meeza, and installments across the Arab world.
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.aps_enabled}
                      onChange={(e) => handleChange("aps_enabled", e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    <span className="ms-2 text-xs font-bold text-gray-700 dark:text-gray-300">
                      {formData.aps_enabled ? "Enabled" : "Disabled"}
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Environment Mode
                    </label>
                    <select
                      value={formData.aps_environment}
                      onChange={(e) => handleChange("aps_environment", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 font-semibold text-brand-600"
                    >
                      <option value="sandbox">Sandbox / Test Mode</option>
                      <option value="production">Live / Production Mode</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Primary Transaction Currency
                    </label>
                    <select
                      value={formData.aps_currency}
                      onChange={(e) => handleChange("aps_currency", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 font-mono"
                    >
                      <option value="USD">USD ($ - United States Dollar)</option>
                      <option value="EGP">EGP (E£ - Egyptian Pound)</option>
                      <option value="EUR">EUR (€ - Euro)</option>
                      <option value="GBP">GBP (£ - British Pound)</option>
                      <option value="SAR">SAR (Saudi Riyal)</option>
                      <option value="AED">AED (UAE Dirham)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Merchant Identifier
                    </label>
                    <input
                      type="text"
                      value={formData.aps_merchant_id}
                      onChange={(e) => handleChange("aps_merchant_id", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Access Code
                    </label>
                    <input
                      type="text"
                      value={formData.aps_access_code}
                      onChange={(e) => handleChange("aps_access_code", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      SHA Request Passphrase
                    </label>
                    <div className="relative">
                      <input
                        type={showApsRequestPhrase ? "text" : "password"}
                        value={formData.aps_sha_request_phrase}
                        onChange={(e) => handleChange("aps_sha_request_phrase", e.target.value)}
                        autoComplete="off"
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApsRequestPhrase(!showApsRequestPhrase)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700"
                      >
                        {showApsRequestPhrase ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      SHA Response Passphrase
                    </label>
                    <div className="relative">
                      <input
                        type={showApsResponsePhrase ? "text" : "password"}
                        value={formData.aps_sha_response_phrase}
                        onChange={(e) => handleChange("aps_sha_response_phrase", e.target.value)}
                        autoComplete="off"
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApsResponsePhrase(!showApsResponsePhrase)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700"
                      >
                        {showApsResponsePhrase ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      SHA Hash Algorithm
                    </label>
                    <select
                      value={formData.aps_sha_type}
                      onChange={(e) => handleChange("aps_sha_type", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 font-mono"
                    >
                      <option value="SHA-256">SHA-256 (Default & Recommended)</option>
                      <option value="SHA-512">SHA-512</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Webhook Return URL
                    </label>
                    <input
                      type="text"
                      value={formData.aps_return_url}
                      onChange={(e) => handleChange("aps_return_url", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={formData.aps_allow_apple_pay}
                      onChange={(e) => handleChange("aps_allow_apple_pay", e.target.checked)}
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    Enable Apple Pay Direct Checkout
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={formData.aps_allow_installments}
                      onChange={(e) => handleChange("aps_allow_installments", e.target.checked)}
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    Enable Bank Monthly Installments (Egypt & Gulf)
                  </label>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 5. ALPT & Virtual Classrooms                             */}
            {/* ======================================================== */}
            {activeTab === "alptClassroom" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    🎓 ALPT Proficiency & Virtual Classrooms
                  </h2>
                  <p className="text-xs text-gray-500">
                    Links to ALPT exam testing portal, SSO keys, and video lecture rooms (Zoom/Meet).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      ALPT Testing Suite URL
                    </label>
                    <input
                      type="text"
                      value={formData.alpt_portal_url}
                      onChange={(e) => handleChange("alpt_portal_url", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      ALPT SSO Exchange Secret
                    </label>
                    <input
                      type="text"
                      value={formData.alpt_sso_secret}
                      onChange={(e) => handleChange("alpt_sso_secret", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                  <h3 className="text-sm font-bold text-gray-900 mb-3 dark:text-white">
                    Virtual Classroom Video Provider
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                        Provider Platform
                      </label>
                      <select
                        value={formData.classroom_provider}
                        onChange={(e) => handleChange("classroom_provider", e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                      >
                        <option value="zoom">Zoom Video SDK / Meetings</option>
                        <option value="meet">Google Meet Enterprise</option>
                        <option value="teams">Microsoft Teams</option>
                        <option value="webrtc">In-House WebRTC Classroom</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                        Zoom Account ID
                      </label>
                      <input
                        type="text"
                        value={formData.zoom_account_id}
                        onChange={(e) => handleChange("zoom_account_id", e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                        Zoom Client ID
                      </label>
                      <input
                        type="text"
                        value={formData.zoom_client_id}
                        onChange={(e) => handleChange("zoom_client_id", e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 6. SEO & Social Media Tab                                */}
            {/* ======================================================== */}
            {activeTab === "seoSocial" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    🔍 SEO, Analytics & Social Media Profiles
                  </h2>
                  <p className="text-xs text-gray-500">
                    Search engine optimization, OpenGraph tags, Google Analytics 4, and social handles.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                    Default Meta Title (Google Search)
                  </label>
                  <input
                    type="text"
                    value={formData.seo_meta_title}
                    onChange={(e) => handleChange("seo_meta_title", e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                    Default Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={formData.seo_meta_description}
                    onChange={(e) => handleChange("seo_meta_description", e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                    Meta Keywords (Comma separated)
                  </label>
                  <input
                    type="text"
                    value={formData.seo_meta_keywords}
                    onChange={(e) => handleChange("seo_meta_keywords", e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      GA4 Measurement ID
                    </label>
                    <input
                      type="text"
                      value={formData.ga4_measurement_id}
                      onChange={(e) => handleChange("ga4_measurement_id", e.target.value)}
                      placeholder="G-XXXXXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Google Tag Manager ID
                    </label>
                    <input
                      type="text"
                      value={formData.gtm_container_id}
                      onChange={(e) => handleChange("gtm_container_id", e.target.value)}
                      placeholder="GTM-XXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Meta / Facebook Pixel ID
                    </label>
                    <input
                      type="text"
                      value={formData.facebook_pixel_id}
                      onChange={(e) => handleChange("facebook_pixel_id", e.target.value)}
                      placeholder="1234567890"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                  <h3 className="text-sm font-bold text-gray-900 mb-3 dark:text-white">
                    Official Social Media Channels
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Facebook Page URL
                      </label>
                      <input
                        type="text"
                        value={formData.facebook_url}
                        onChange={(e) => handleChange("facebook_url", e.target.value)}
                        className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Twitter / X Profile URL
                      </label>
                      <input
                        type="text"
                        value={formData.twitter_url}
                        onChange={(e) => handleChange("twitter_url", e.target.value)}
                        className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Instagram Profile URL
                      </label>
                      <input
                        type="text"
                        value={formData.instagram_url}
                        onChange={(e) => handleChange("instagram_url", e.target.value)}
                        className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        YouTube Channel URL
                      </label>
                      <input
                        type="text"
                        value={formData.youtube_url}
                        onChange={(e) => handleChange("youtube_url", e.target.value)}
                        className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 7. Email & Notifications Tab                             */}
            {/* ======================================================== */}
            {activeTab === "emailSmtp" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    📧 Email Delivery & Notification Templates
                  </h2>
                  <p className="text-xs text-gray-500">
                    SMTP server host, authentication, sender identity, and automatic student confirmation emails.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Mail Driver
                    </label>
                    <select
                      value={formData.mail_driver}
                      onChange={(e) => handleChange("mail_driver", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800 font-semibold"
                    >
                      <option value="smtp">Standard SMTP (Recommended)</option>
                      <option value="sendgrid">SendGrid API</option>
                      <option value="mailgun">Mailgun API</option>
                      <option value="ses">Amazon SES</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      SMTP Host
                    </label>
                    <input
                      type="text"
                      value={formData.smtp_host}
                      onChange={(e) => handleChange("smtp_host", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      SMTP Port & Security
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formData.smtp_port}
                        onChange={(e) => handleChange("smtp_port", e.target.value)}
                        className="w-20 px-3 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                      <select
                        value={formData.smtp_encryption}
                        onChange={(e) => handleChange("smtp_encryption", e.target.value)}
                        className="flex-1 px-3 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                      >
                        <option value="tls">TLS</option>
                        <option value="ssl">SSL</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      SMTP Username
                    </label>
                    <input
                      type="text"
                      value={formData.smtp_username}
                      onChange={(e) => handleChange("smtp_username", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      SMTP Password
                    </label>
                    <div className="relative">
                      <input
                        type={showSmtpPassword ? "text" : "password"}
                        value={formData.smtp_password}
                        onChange={(e) => handleChange("smtp_password", e.target.value)}
                        autoComplete="new-password"
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-gray-200 rounded-xl dark:bg-gray-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700"
                      >
                        {showSmtpPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Sender "From" Display Name
                    </label>
                    <input
                      type="text"
                      value={formData.mail_from_name}
                      onChange={(e) => handleChange("mail_from_name", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1 dark:text-gray-300">
                      Sender "From" Email Address
                    </label>
                    <input
                      type="email"
                      value={formData.mail_from_email}
                      onChange={(e) => handleChange("mail_from_email", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl dark:bg-gray-800"
                    />
                  </div>
                </div>

                <div className="pt-2 space-y-2.5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={formData.notify_admin_on_booking}
                      onChange={(e) => handleChange("notify_admin_on_booking", e.target.checked)}
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    Notify Administrator via email immediately upon new lesson booking
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={formData.notify_student_reminder}
                      onChange={(e) => handleChange("notify_student_reminder", e.target.checked)}
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    Send automated reminder email to student 2 hours before scheduled session
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={formData.send_payment_receipt}
                      onChange={(e) => handleChange("send_payment_receipt", e.target.checked)}
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    Send PDF receipt and invoice to student on successful payment
                  </label>
                </div>
              </div>
            )}

            {/* Bottom Save Action Bar */}
            <div className="pt-6 border-t border-gray-100 flex items-center justify-between dark:border-gray-800">
              <span className="text-xs text-gray-400">
                All changes take effect immediately across public pages and API hooks.
              </span>

              <button
                type="submit"
                disabled={saving}
                className="px-8 py-3 text-xs font-bold text-white uppercase tracking-wider bg-brand-500 hover:bg-brand-600 rounded-xl shadow-md shadow-brand-500/20 transition-all cursor-pointer"
              >
                {saving ? "Saving Changes..." : "Save Configuration"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
