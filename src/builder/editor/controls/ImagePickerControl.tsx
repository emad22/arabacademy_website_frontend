"use client";

import React, { useRef, useState } from "react";
import type { ControlDef } from "../../core/schema";

interface ImagePickerControlProps {
  control: ControlDef;
  value: string;
  onChange: (val: string) => void;
}

export async function uploadMediaFile(file: File): Promise<string> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("aa_token") ||
        document.cookie
          .split("; ")
          .find((r) => r.startsWith("aa_token=") || r.startsWith("auth_token="))
          ?.split("=")[1] ||
        null
      : null;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", "builder");

  const res = await fetch(`${apiUrl}/api/v1/cms/media/upload`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Upload failed");
  }

  const data = json.data || {};
  // Prefer building from apiUrl + file_path so the port/host matches NEXT_PUBLIC_API_URL
  // even if Laravel's APP_URL differs (e.g. localhost vs 127.0.0.1:8000).
  if (data.file_path) {
    return `${apiUrl.replace(/\/+$/, "")}/storage/${String(data.file_path).replace(/^\/+/, "")}`;
  }
  if (data.url) return String(data.url);
  throw new Error("No file URL returned by server");
}

export function ImagePickerControl({ control, value, onChange }: ImagePickerControlProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const url = await uploadMediaFile(file);
      onChange(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div style={{ marginBottom: "12px" }}>
      <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
        {control.label}
      </label>

      {/* Image Preview thumbnail */}
      {value && value !== "null" && value !== "undefined" ? (
        <div style={{ position: "relative", marginBottom: "6px", borderRadius: "6px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Preview"
            style={{ width: "100%", maxHeight: "120px", objectFit: "cover", display: "block", background: "#f1f5f9" }}
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='60'><text y='35' x='10' font-size='12' fill='%2394a3b8'>Invalid image</text></svg>";
            }}
          />
          <button
            type="button"
            onClick={() => onChange("")}
            title="Remove image"
            style={{
              position: "absolute",
              top: "4px",
              right: "4px",
              background: "rgba(0,0,0,0.6)",
              color: "white",
              border: "none",
              borderRadius: "4px",
              padding: "2px 6px",
              fontSize: "11px",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
      ) : null}

      <div style={{ display: "flex", gap: "6px" }}>
        <input
          type="text"
          value={value ?? ""}
          placeholder={control.placeholder || "Image URL (https://…)"}
          onChange={(e) => onChange(e.target.value)}
          style={{
            flex: 1,
            padding: "6px 8px",
            fontSize: "12px",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            outline: "none",
            background: "white",
            color: "#1e293b",
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          style={{
            padding: "6px 10px",
            fontSize: "11px",
            fontWeight: 600,
            borderRadius: "6px",
            border: "1px solid #c7d2fe",
            background: "#eef2ff",
            color: "#4338ca",
            cursor: uploading ? "default" : "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </div>
      {uploadError && (
        <div style={{ fontSize: "11px", color: "#dc2626", marginTop: "4px" }}>{uploadError}</div>
      )}
    </div>
  );
}
