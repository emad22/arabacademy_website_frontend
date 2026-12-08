"use client";

import { useEffect, useState, useRef } from "react";
import { apiFetch } from "@/lib/apiFetch";
import Link from "next/link";

interface MediaItem {
  id: number;
  title?: string;
  file_name: string;
  file_path: string;
  url: string;
  mime_type: string;
  file_size: number;
  width?: number;
  height?: number;
  folder: string;
  created_at?: string;
}

export default function AdminMediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch real media from Laravel backend
  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/v1/cms/media?per_page=100");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setItems(json.data);
      } else {
        setItems([]);
      }
    } catch {
      showToast("error", "Could not reach backend API server. Verify Laravel backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const showToast = (type: "success" | "error", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Upload handler
  const handleFileUpload = async (files: FileList | null, folderName = "branding") => {
    if (!files || files.length === 0) return;

    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folderName);
      formData.append("title", file.name.replace(/\.[^/.]+$/, ""));

      try {
        const res = await apiFetch("/api/v1/cms/media/upload", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();
        if (json.success) {
          successCount++;
        }
      } catch (err) {
        console.error("Upload error:", err);
      }
    }

    setUploading(false);
    if (successCount > 0) {
      showToast("success", `Successfully uploaded ${successCount} files to Media Library!`);
      fetchMedia();
    } else {
      showToast("error", "Failed to upload file. Check file size and format.");
    }
  };

  // Copy URL to clipboard
  const handleCopyUrl = (item: MediaItem) => {
    const fullUrl = item.url.startsWith("http")
      ? item.url
      : `${process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"}${item.url}`;

    navigator.clipboard.writeText(fullUrl);
    setCopiedId(item.id);
    showToast("success", `Copied link for (${item.file_name}) to clipboard!`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Delete Media
  const handleDeleteMedia = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this file?")) return;

    try {
      const res = await apiFetch(`/api/v1/cms/media/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setItems(items.filter((item) => item.id !== id));
        if (selectedItem?.id === id) setSelectedItem(null);
        showToast("success", "File deleted successfully.");
      } else {
        showToast("error", json.message || "Failed to delete file.");
      }
    } catch {
      showToast("error", "Error occurred while deleting file.");
    }
  };

  // Quick Action: Set as Logo or Favicon in Site Settings
  const handleSetAs = async (item: MediaItem, key: "logo_light_url" | "logo_dark_url" | "favicon_url", label: string) => {
    try {
      // Use relative or full URL
      const finalUrl = item.url;
      const res = await apiFetch("/api/v1/cms/settings", {
        method: "POST",
        body: JSON.stringify({
          group: "appearance",
          settings: {
            [key]: finalUrl,
          },
        }),
      });
      const json = await res.json();
      if (json.success) {
        showToast("success", `Successfully set (${item.file_name}) as site ${label}!`);
      } else {
        showToast("error", "Failed to save setting.");
      }
    } catch {
      showToast("error", "Server communication error.");
    }
  };

  // Format File Size
  const formatSize = (bytes: number) => {
    if (!bytes) return "0 KB";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Filter items
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.file_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.title && item.title.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesFolder = selectedFolder === "all" || item.folder === selectedFolder;
    return matchesSearch && matchesFolder;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 mb-1">
            <span>Website Management</span>
            <span>&bull;</span>
            <span>Asset Storage</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <span>Media & Assets Library</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 font-semibold">
              {items.length} files
            </span>
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Upload photos, logos, banners and assets. Copy links or set directly as site Logo or Favicon.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/appearance"
            className="px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors shadow-xs dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200"
          >
            🎨 Appearance & Logo Settings
          </Link>

          <input
            type="file"
            ref={fileInputRef}
            multiple
            accept="image/*,.ico,.svg,.pdf"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files)}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-5 py-2 text-xs font-bold text-white uppercase tracking-wider bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            {uploading ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Uploading...
              </>
            ) : (
              <>
                <span>⬆️</span>
                <span>Upload New Images</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`p-4 rounded-xl text-sm font-medium border flex items-center justify-between animate-in fade-in duration-200 shadow-xs ${
            toastMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{toastMessage.type === "success" ? "✓" : "⚠️"}</span>
            <span>{toastMessage.text}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-xs opacity-60 hover:opacity-100">
            &times;
          </button>
        </div>
      )}

      {/* Quick Help Guide Banner */}
      <div className="bg-gradient-to-r from-brand-50 to-white dark:from-brand-950/20 dark:to-gray-900 border border-brand-200 dark:border-brand-900/40 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900/60 flex items-center justify-center text-lg text-brand-700 dark:text-brand-300 shrink-0">
            💡
          </div>
          <div>
            <div className="text-xs font-bold text-brand-900 dark:text-brand-200 uppercase tracking-wider">
              How to use uploaded images?
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
              1. Click <strong>&quot;Set as Logo&quot;</strong> or <strong>&quot;Set as Favicon&quot;</strong> to link an asset immediately.<br />
              2. Or click <strong>&quot;Copy Link&quot;</strong> to use the image in any page, article, or site setting.
            </div>
          </div>
        </div>

        <Link
          href="/admin/appearance"
          className="text-xs font-bold text-brand-600 hover:text-brand-700 bg-white dark:bg-gray-800 px-3.5 py-2 rounded-xl border border-brand-200 dark:border-brand-800 shadow-xs whitespace-nowrap self-start md:self-auto"
        >
          Go to Appearance & Logo Settings &rarr;
        </Link>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFileUpload(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-brand-500 rounded-2xl p-6 text-center cursor-pointer bg-gray-50/50 dark:bg-gray-800/30 transition-colors group"
      >
        <div className="max-w-md mx-auto space-y-2">
          <div className="text-3xl group-hover:scale-110 transition-transform inline-block">
            📁
          </div>
          <div className="text-sm font-bold text-gray-800 dark:text-gray-200">
            Drag and drop files here, or click to browse
          </div>
          <p className="text-xs text-gray-500">
            Supports PNG, JPG, SVG, WebP, Favicon (.ico) up to 20MB per file
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3 rounded-2xl border border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Media" },
            { id: "branding", label: "Brand Logos" },
            { id: "uploads", label: "General Uploads" },
            { id: "hero", label: "Hero Banners" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedFolder(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap transition-colors ${
                selectedFolder === tab.id
                  ? "bg-brand-600 text-white shadow-xs"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by filename or title..."
            className="w-full px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="py-20 text-center text-sm text-gray-400">
          Loading media library...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-16 text-center border border-gray-200 dark:border-gray-800 rounded-2xl bg-white dark:bg-gray-900 space-y-3">
          <div className="text-4xl text-gray-300">🖼️</div>
          <div className="text-sm font-semibold text-gray-600 dark:text-gray-300">
            No files uploaded in this category yet.
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 text-xs font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-xl border border-brand-200"
          >
            + Upload your first image now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="group bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden hover:shadow-lg transition-all flex flex-col justify-between"
            >
              {/* Image Preview Container */}
              <div
                onClick={() => setSelectedItem(item)}
                className="h-44 bg-gray-50 dark:bg-gray-800/40 flex items-center justify-center p-4 border-b border-gray-100 dark:border-gray-800 relative cursor-pointer overflow-hidden"
              >
                {item.mime_type.startsWith("image/") || item.file_name.endsWith(".svg") || item.file_name.endsWith(".ico") ? (
                  <img
                    src={item.url}
                    alt={item.file_name}
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="text-4xl text-gray-400">📄</div>
                )}

                {/* Dimensions badge if available */}
                {item.width && item.height && (
                  <span className="absolute bottom-2 left-2 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-black/60 text-white backdrop-blur-xs">
                    {item.width} &times; {item.height}
                  </span>
                )}
              </div>

              {/* Item Info */}
              <div className="p-4 space-y-3">
                <div>
                  <div className="text-xs font-bold text-gray-900 dark:text-white truncate" title={item.file_name}>
                    {item.file_name}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
                    <span>{formatSize(item.file_size)}</span>
                    <span className="capitalize">{item.folder}</span>
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center gap-1.5">
                  <button
                    onClick={() => handleCopyUrl(item)}
                    className="flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 transition-colors flex items-center justify-center gap-1"
                  >
                    <span>{copiedId === item.id ? "✓ Copied" : "📋 Copy Link"}</span>
                  </button>

                  <button
                    onClick={() => handleDeleteMedia(item.id)}
                    title="Delete File"
                    className="p-1.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                  >
                    🗑️
                  </button>
                </div>

                {/* Direct "Use As" Shortcuts */}
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    onClick={() => handleSetAs(item, "logo_light_url", "Main Header Logo")}
                    className="py-1 px-1.5 text-[10px] font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 rounded-md border border-brand-200 dark:border-brand-900/60 transition-colors truncate"
                  >
                    Set as Logo
                  </button>
                  <button
                    onClick={() => handleSetAs(item, "favicon_url", "Favicon")}
                    className="py-1 px-1.5 text-[10px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 rounded-md border border-amber-200 dark:border-amber-900/60 transition-colors truncate"
                  >
                    Set as Favicon
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details & Preview Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 max-w-2xl w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">
                File Details: {selectedItem.file_name}
              </h3>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Preview image */}
              <div className="h-64 bg-gray-50 dark:bg-gray-800 rounded-xl p-4 flex items-center justify-center border border-gray-200 dark:border-gray-700">
                <img
                  src={selectedItem.url}
                  alt={selectedItem.file_name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              {/* Metadata & Direct Assignment */}
              <div className="space-y-4 text-xs">
                <div className="space-y-2">
                  <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                    <span className="font-semibold text-gray-500">File Name:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{selectedItem.file_name}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                    <span className="font-semibold text-gray-500">File Size:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{formatSize(selectedItem.file_size)}</span>
                  </div>
                  {selectedItem.width && selectedItem.height && (
                    <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                      <span className="font-semibold text-gray-500">Dimensions:</span>
                      <span className="font-medium text-gray-900 dark:text-white">{selectedItem.width} &times; {selectedItem.height} px</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                    <span className="font-semibold text-gray-500">File Type:</span>
                    <span className="font-mono text-gray-600 dark:text-gray-400">{selectedItem.mime_type}</span>
                  </div>
                </div>

                {/* Direct URL input with Copy */}
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Direct Image URL:
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={selectedItem.url}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-800 dark:text-gray-200 select-all"
                    />
                    <button
                      onClick={() => handleCopyUrl(selectedItem)}
                      className="px-3 py-1.5 font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-lg whitespace-nowrap"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                {/* Use in Settings */}
                <div className="space-y-1.5 pt-2">
                  <div className="font-semibold text-gray-700 dark:text-gray-300">
                    Quick Brand Identity Actions:
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      onClick={() => handleSetAs(selectedItem, "logo_light_url", "Header Logo (Light)")}
                      className="w-full py-2 px-3 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-lg text-right flex items-center justify-between"
                    >
                      <span>Set as Primary Header Logo (Light)</span>
                      <span>&rarr;</span>
                    </button>
                    <button
                      onClick={() => handleSetAs(selectedItem, "logo_dark_url", "Dark Theme Logo")}
                      className="w-full py-2 px-3 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg text-right flex items-center justify-between"
                    >
                      <span>Set as Dark Theme Logo</span>
                      <span>&rarr;</span>
                    </button>
                    <button
                      onClick={() => handleSetAs(selectedItem, "favicon_url", "Browser Favicon")}
                      className="w-full py-2 px-3 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-right flex items-center justify-between"
                    >
                      <span>Set as Browser Favicon</span>
                      <span>&rarr;</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
