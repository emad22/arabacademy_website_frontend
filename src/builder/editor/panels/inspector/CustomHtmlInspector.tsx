"use client";

import React, { useMemo, useRef, useState } from "react";
import type { BuilderNode } from "../../../core/types";
import { useEditorStore } from "../../store/editorStore";
import { uploadMediaFile } from "../../controls/ImagePickerControl";
import { convertHtmlToBuilderNodes } from "../../../utils/htmlToBuilderNodes";

interface CustomHtmlInspectorProps {
  node: BuilderNode;
}

type CodeTab = "desktop" | "tablet" | "mobile" | "global" | "animations";

interface DetectedImg {
  index: number;
  className: string;
  alt: string;
  src: string;
  rawTag: string;
}

interface DetectedBg {
  className: string;
  url: string;
}

function detectImagesInHtml(html: string): DetectedImg[] {
  const results: DetectedImg[] = [];
  const regex = /<img\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = regex.exec(html)) !== null) {
    const tag = match[0];
    const cls = tag.match(/\bclass=["']([^"']*)["']/i)?.[1] || "";
    const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1] || "";
    const src = tag.match(/\bsrc=["']([^"']*)["']/i)?.[1] || "";
    results.push({ index: idx++, className: cls, alt, src, rawTag: tag });
  }
  return results;
}

/** Detect CSS classes that use background-image or background-size: cover (e.g. .photo) */
function detectBgClassesInCss(css: string): DetectedBg[] {
  const results: DetectedBg[] = [];
  const seen = new Set<string>();
  const ruleRegex = /\.([a-zA-Z0-9_-]+)\s*\{([^}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRegex.exec(css)) !== null) {
    const className = match[1];
    const body = match[2];
    if (seen.has(className)) continue;
    if (/background-image\s*:|background-size\s*:\s*cover/i.test(body)) {
      seen.add(className);
      const urlMatch = body.match(/background-image\s*:\s*url\(\s*["']?([^"')]+)["']?\s*\)/i);
      results.push({ className, url: urlMatch?.[1] || "" });
    }
  }
  return results;
}

function setBgImageInCss(css: string, className: string, newUrl: string): string {
  const escaped = className.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const ruleRegex = new RegExp(`(\\.${escaped}\\s*\\{)([^}]*)(\\})`, "i");
  return css.replace(ruleRegex, (_m, open, body, close) => {
    const cleanedBody = body.replace(/background-image\s*:[^;]*;?/gi, "").trim();
    if (!newUrl) {
      return `${open}\n  ${cleanedBody}\n${close}`;
    }
    return `${open}\n  ${cleanedBody}${cleanedBody ? "\n  " : ""}background-image: url("${newUrl}");\n${close}`;
  });
}

function replaceImageSrcAtIndex(html: string, targetIndex: number, newUrl: string): string {
  let idx = 0;
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const currentIdx = idx++;
    if (currentIdx !== targetIndex) return tag;
    if (/\bsrc=["'][^"']*["']/i.test(tag)) {
      return tag.replace(/\bsrc=["'][^"']*["']/i, `src="${newUrl}"`);
    }
    return tag.replace(/<img\b/i, `<img src="${newUrl}"`);
  });
}

function normalizeToken(str: string): string {
  return str
    .toLowerCase()
    .replace(/\.(png|jpg|jpeg|webp|svg|gif)$/i, "")
    .replace(/[-_\s]*(icon|img|image)$/i, "")
    .replace(/[^a-z0-9]/g, "");
}

export function CustomHtmlInspector({ node }: CustomHtmlInspectorProps) {
  const updateNodeProps = useEditorStore((s) => s.updateNodeProps);
  const addNode = useEditorStore((s) => s.addNode);
  const replaceNodeWithNodes = useEditorStore((s) => s.replaceNodeWithNodes);
  const setDevice = useEditorStore((s) => s.setDevice);

  const [tab, setTab] = useState<CodeTab>("desktop");
  const [bulkUploading, setBulkUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [unmatchedTray, setUnmatchedTray] = useState<{ name: string; url: string }[]>([]);
  const [selectedTrayUrl, setSelectedTrayUrl] = useState<string | null>(null);
  const bulkInputRef = useRef<HTMLInputElement>(null);

  const props = (node.props || {}) as Record<string, string>;
  const html = props.html || "";
  const css = props.css || "";
  const globalCss = props.globalCss || "";
  const animationsCss = props.animationsCss || "";
  const tabletHtml = props.tabletHtml || "";
  const tabletCss = props.tabletCss || "";
  const mobileHtml = props.mobileHtml || "";
  const mobileCss = props.mobileCss || "";
  const renderMode = props.renderMode || "auto";

  const activeHtmlKey = tab === "tablet" ? "tabletHtml" : tab === "mobile" ? "mobileHtml" : "html";
  const activeHtmlValue = tab === "tablet" ? tabletHtml : tab === "mobile" ? mobileHtml : html;
  const activeCssKey = tab === "tablet" ? "tabletCss" : tab === "mobile" ? "mobileCss" : "css";
  const activeCssValue = tab === "tablet" ? tabletCss : tab === "mobile" ? mobileCss : css;

  const detectedImages = useMemo(() => detectImagesInHtml(activeHtmlValue), [activeHtmlValue]);
  const detectedBgs = useMemo(() => detectBgClassesInCss(activeCssValue), [activeCssValue]);

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setBulkUploading(true);
    setStatusMsg(null);
    try {
      let updatedHtml = activeHtmlValue;
      let matchedCount = 0;
      const unmatched: { name: string; url: string }[] = [];

      for (const file of files) {
        const url = await uploadMediaFile(file);
        const fileNorm = normalizeToken(file.name);

        // Match by filename against className, alt, or existing src
        const currentImgs = detectImagesInHtml(updatedHtml);
        let bestIdx = -1;
        if (fileNorm) {
          for (const img of currentImgs) {
            const clsNorm = normalizeToken(img.className);
            const altNorm = normalizeToken(img.alt);
            const srcNorm = normalizeToken(img.src.split("/").pop() || "");
            if (
              (clsNorm && (clsNorm.includes(fileNorm) || fileNorm.includes(clsNorm))) ||
              (altNorm && (altNorm.includes(fileNorm) || fileNorm.includes(altNorm))) ||
              (srcNorm && (srcNorm.includes(fileNorm) || fileNorm.includes(srcNorm)))
            ) {
              bestIdx = img.index;
              break;
            }
          }
        }

        if (bestIdx !== -1) {
          updatedHtml = replaceImageSrcAtIndex(updatedHtml, bestIdx, url);
          matchedCount++;
        } else {
          unmatched.push({ name: file.name, url });
        }
      }

      updateNodeProps(node.id, { [activeHtmlKey]: updatedHtml });
      if (unmatched.length > 0) {
        setUnmatchedTray((prev) => [...prev, ...unmatched]);
        setSelectedTrayUrl(unmatched[0].url);
      }
      setStatusMsg(
        `Uploaded ${files.length} file(s): ${matchedCount} auto-matched${unmatched.length ? `, ${unmatched.length} ready to assign below` : ""}.`
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Bulk upload failed.");
    } finally {
      setBulkUploading(false);
      if (bulkInputRef.current) bulkInputRef.current.value = "";
    }
  };

  const handleSingleImageUpload = async (imgIndex: number, file: File) => {
    setStatusMsg(null);
    try {
      const url = await uploadMediaFile(file);
      const updated = replaceImageSrcAtIndex(activeHtmlValue, imgIndex, url);
      updateNodeProps(node.id, { [activeHtmlKey]: updated });
      setStatusMsg(`Updated image #${imgIndex + 1} with uploaded file.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Image upload failed.");
    }
  };

  const handleSingleBgUpload = async (className: string, file: File) => {
    setStatusMsg(null);
    try {
      const url = await uploadMediaFile(file);
      const updatedCss = setBgImageInCss(activeCssValue, className, url);
      updateNodeProps(node.id, { [activeCssKey]: updatedCss });
      setStatusMsg(`Updated background image for .${className}.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Background upload failed.");
    }
  };

  const handleConvertToElements = () => {
    try {
      const nodes = convertHtmlToBuilderNodes(html, css, globalCss, {
        tabletHtml,
        tabletCss,
        mobileHtml,
        mobileCss,
      });
      if (nodes.length === 0) {
        setStatusMsg("No convertible HTML elements found.");
        return;
      }

      const responsiveCount = nodes.filter((n) => n.hidden?.desktop).length;
      const replaceOriginal = window.confirm(
        responsiveCount > 0
          ? `Converted into ${nodes.length} editable section(s) — including ${responsiveCount} responsive (tablet/mobile) section(s) that replace the desktop one on smaller screens. Replace the Custom HTML block? (Cancel to keep both)`
          : `Converted into ${nodes.length} editable section(s). Replace the Custom HTML block? (Cancel to keep both)`
      );

      if (replaceOriginal) {
        // Converted sections must land where the Custom HTML block was, not at the
        // end of the page. replaceNodeWithNodes swaps it in place atomically.
        if (!replaceNodeWithNodes(node.id, nodes)) {
          setStatusMsg("Could not replace the Custom HTML block — page structure limit reached. Original block kept.");
        }
        return;
      }

      const rejected = nodes.filter((n) => !addNode(n, null));
      if (rejected.length > 0) {
        setStatusMsg(
          `Could not add ${rejected.length} of ${nodes.length} section(s) — page structure limit reached.`
        );
        return;
      }
      setStatusMsg(`Added ${nodes.length} editable section(s) to the page.`);
    } catch (err) {
      console.error("[Convert HTML] failed:", err);
      setStatusMsg(
        err instanceof Error ? `Convert failed: ${err.message}` : "Convert failed: unexpected error."
      );
    }
  };

  const codeBoxStyle: React.CSSProperties = {
    width: "100%",
    fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
    fontSize: "12px",
    lineHeight: "1.55",
    background: "#0f172a",
    color: "#e2e8f0",
    border: "1px solid #334155",
    borderRadius: "6px",
    padding: "10px",
    resize: "vertical",
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* Quick Actions: Convert to Elements + Render Mode */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
        <button
          type="button"
          onClick={handleConvertToElements}
          style={{
            width: "100%",
            padding: "8px 10px",
            borderRadius: "6px",
            border: "none",
            background: "linear-gradient(135deg, #4f46e5, #6366f1)",
            color: "white",
            fontSize: "12px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          ✨ Convert HTML to Editable Elements
        </button>

        <div>
          <label style={{ display: "block", fontSize: "10px", fontWeight: 700, color: "#64748b", marginBottom: "4px", textTransform: "uppercase" }}>
            Render Mode
          </label>
          <select
            value={renderMode}
            onChange={(e) => updateNodeProps(node.id, { renderMode: e.target.value })}
            style={{ width: "100%", padding: "6px 8px", fontSize: "12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "white" }}
          >
            <option value="auto">Auto (Isolate full HTML / :root)</option>
            <option value="raw">Exact Raw (100% As-Is — No Overrides)</option>
            <option value="iframe">Isolated Sandbox (Iframe)</option>
            <option value="inline">Inline (Same DOM)</option>
          </select>
        </div>
      </div>

      {/* Responsive Code Tabs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "4px", background: "#f1f5f9", padding: "4px", borderRadius: "8px" }}>
        {(
          [
            { key: "desktop", label: "🖥 Desk", dev: "desktop" },
            { key: "tablet", label: "📱 Tab", dev: "tablet" },
            { key: "mobile", label: "📲 Mob", dev: "mobile" },
            { key: "global", label: "🌐 CSS", dev: null },
            { key: "animations", label: "✨ Anim", dev: null },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key);
              if (t.dev) setDevice(t.dev);
            }}
            style={{
              padding: "6px 4px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "6px",
              border: "none",
              background: tab === t.key ? "white" : "transparent",
              color: tab === t.key ? "#4f46e5" : "#64748b",
              boxShadow: tab === t.key ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Code Editors per Tab */}
      {tab === "desktop" && (
        <>
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
              Desktop HTML
            </label>
            <textarea
              rows={9}
              spellCheck={false}
              value={html}
              onChange={(e) => updateNodeProps(node.id, { html: e.target.value })}
              placeholder="<div class='hero'>...</div>"
              style={codeBoxStyle}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
              Desktop CSS
            </label>
            <textarea
              rows={9}
              spellCheck={false}
              value={css}
              onChange={(e) => updateNodeProps(node.id, { css: e.target.value })}
              placeholder=".hero { display: flex; ... }"
              style={codeBoxStyle}
            />
          </div>
        </>
      )}

      {tab === "tablet" && (
        <>
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
              Tablet HTML (Optional — leave empty to reuse Desktop)
            </label>
            <textarea
              rows={8}
              spellCheck={false}
              value={tabletHtml}
              onChange={(e) => updateNodeProps(node.id, { tabletHtml: e.target.value })}
              placeholder="Paste Tablet-specific HTML here..."
              style={codeBoxStyle}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
              Tablet CSS (@media max-width: 1024px)
            </label>
            <textarea
              rows={8}
              spellCheck={false}
              value={tabletCss}
              onChange={(e) => updateNodeProps(node.id, { tabletCss: e.target.value })}
              placeholder=".hero { padding: 64px 24px; gap: 32px; }"
              style={codeBoxStyle}
            />
          </div>
        </>
      )}

      {tab === "mobile" && (
        <>
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
              Mobile HTML (Optional — leave empty to reuse Desktop)
            </label>
            <textarea
              rows={8}
              spellCheck={false}
              value={mobileHtml}
              onChange={(e) => updateNodeProps(node.id, { mobileHtml: e.target.value })}
              placeholder="Paste Mobile-specific HTML here..."
              style={codeBoxStyle}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
              Mobile CSS (@media max-width: 767px)
            </label>
            <textarea
              rows={8}
              spellCheck={false}
              value={mobileCss}
              onChange={(e) => updateNodeProps(node.id, { mobileCss: e.target.value })}
              placeholder=".hero { flex-direction: column; padding: 48px 16px; }"
              style={codeBoxStyle}
            />
          </div>
        </>
      )}

      {tab === "global" && (
        <div>
          <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
            Global CSS (:root variables, fonts, @keyframes)
          </label>
          <textarea
            rows={14}
            spellCheck={false}
            value={globalCss}
            onChange={(e) => updateNodeProps(node.id, { globalCss: e.target.value })}
            placeholder=":root { --color-blanchedalmond: #fbedca; }"
            style={codeBoxStyle}
          />
        </div>
      )}

      {tab === "animations" && (
        <div>
          <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
            Animations CSS (@keyframes, hover, transitions)
          </label>
          <span dir="rtl" style={{ fontSize: "10px", lineHeight: 1.5, color: "#64748b", display: "block", marginBottom: "6px" }}>
            ضع هنا كل الـ @keyframes وقواعد الأنيميشن الخاصة بالعنصر ده — بتتطبق أوتوماتيك على الكود في Desk / Tab / Mob.
          </span>
          <textarea
            rows={14}
            spellCheck={false}
            value={animationsCss}
            onChange={(e) => updateNodeProps(node.id, { animationsCss: e.target.value })}
            placeholder={`.course-card {\n  transition: transform 0.3s ease;\n}\n.course-card:hover {\n  transform: translateY(-6px);\n}\n\n@keyframes fadeUp {\n  from { opacity: 0; transform: translateY(20px); }\n  to { opacity: 1; transform: translateY(0); }\n}`}
            style={codeBoxStyle}
          />
        </div>
      )}

      {/* Auto Image Upload & Match */}
      {tab !== "global" && tab !== "animations" && (
        <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#334155" }}>
              🖼 Images &amp; Backgrounds ({detectedImages.length + detectedBgs.length})
            </span>
            <input
              ref={bulkInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleBulkUpload}
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => bulkInputRef.current?.click()}
              disabled={bulkUploading || (detectedImages.length === 0 && detectedBgs.length === 0)}
              style={{
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: 600,
                borderRadius: "6px",
                border: "1px solid #c7d2fe",
                background: "#eef2ff",
                color: "#4338ca",
                cursor: bulkUploading ? "default" : "pointer",
              }}
            >
              {bulkUploading ? "Uploading…" : "⚡ Bulk Upload & Auto-Match"}
            </button>
          </div>

          {statusMsg && (
            <div style={{ fontSize: "11px", color: "#4338ca", background: "#eef2ff", padding: "6px 8px", borderRadius: "6px", marginBottom: "8px" }}>
              {statusMsg}
            </div>
          )}

          {unmatchedTray.length > 0 && (
            <div style={{ marginBottom: "8px", padding: "8px", background: "white", borderRadius: "6px", border: "1px dashed #a5b4fc" }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: "#4338ca", marginBottom: "6px" }}>
                Click an image below, then click &quot;Assign&quot; on any slot:
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {unmatchedTray.map((item, i) => (
                  <button
                    key={`${item.url}-${i}`}
                    type="button"
                    onClick={() => setSelectedTrayUrl(item.url)}
                    title={item.name}
                    style={{
                      padding: "2px",
                      borderRadius: "6px",
                      border: selectedTrayUrl === item.url ? "2px solid #4f46e5" : "1px solid #cbd5e1",
                      background: "#f8fafc",
                      cursor: "pointer",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt={item.name} style={{ width: "36px", height: "36px", objectFit: "contain", display: "block" }} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {detectedImages.length === 0 && detectedBgs.length === 0 ? (
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>No &lt;img&gt; or background-image slots detected.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "280px", overflowY: "auto" }}>
              {detectedBgs.map((bg) => (
                <div
                  key={`bg-${bg.className}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "6px",
                    padding: "6px 8px",
                    background: "#fefce8",
                    borderRadius: "6px",
                    border: "1px solid #fde68a",
                  }}
                >
                  <div style={{ width: "34px", height: "34px", borderRadius: "5px", background: "#f1f5f9", border: "1px solid #e2e8f0", overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {bg.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={bg.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <span style={{ fontSize: "9px", fontWeight: 700, color: "#b45309" }}>BG</span>
                    )}
                  </div>
                  <div style={{ overflow: "hidden", flex: 1 }}>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#1e293b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      .{bg.className} <span style={{ fontSize: "9px", color: "#b45309" }}>(CSS BG)</span>
                    </div>
                    <div style={{ fontSize: "10px", color: bg.url ? "#059669" : "#d97706" }}>
                      {bg.url ? "✓ Assigned" : "Empty background"}
                    </div>
                  </div>
                  {selectedTrayUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = setBgImageInCss(activeCssValue, bg.className, selectedTrayUrl);
                        updateNodeProps(node.id, { [activeCssKey]: updated });
                        setStatusMsg(`Assigned background image to .${bg.className}`);
                      }}
                      style={{
                        padding: "4px 6px",
                        fontSize: "10px",
                        fontWeight: 700,
                        borderRadius: "5px",
                        border: "1px solid #a5b4fc",
                        background: "#eef2ff",
                        color: "#4338ca",
                        cursor: "pointer",
                      }}
                    >
                      Assign
                    </button>
                  )}
                  <label
                    style={{
                      padding: "4px 7px",
                      fontSize: "10px",
                      fontWeight: 600,
                      borderRadius: "5px",
                      border: "1px solid #cbd5e1",
                      background: "white",
                      color: "#334155",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleSingleBgUpload(bg.className, f);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  {bg.url && (
                    <button
                      type="button"
                      title="Clear background"
                      onClick={() => {
                        const updated = setBgImageInCss(activeCssValue, bg.className, "");
                        updateNodeProps(node.id, { [activeCssKey]: updated });
                      }}
                      style={{
                        padding: "4px 6px",
                        fontSize: "10px",
                        fontWeight: 700,
                        borderRadius: "5px",
                        border: "1px solid #fecaca",
                        background: "#fef2f2",
                        color: "#dc2626",
                        cursor: "pointer",
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              {detectedImages.map((img) => (
                <div
                  key={img.index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "6px",
                    padding: "6px 8px",
                    background: "white",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  {/* Thumbnail preview */}
                  <div style={{ width: "34px", height: "34px", borderRadius: "5px", background: "#f1f5f9", border: "1px solid #e2e8f0", overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {img.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img.src} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    ) : (
                      <span style={{ fontSize: "10px", color: "#94a3b8" }}>—</span>
                    )}
                  </div>

                  <div style={{ overflow: "hidden", flex: 1 }}>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#1e293b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {img.className ? `.${img.className.split(" ")[0]}` : img.alt || `Image #${img.index + 1}`}
                    </div>
                    <div style={{ fontSize: "10px", color: img.src ? "#059669" : "#d97706", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {img.src ? "✓ Assigned" : "Empty"}
                    </div>
                  </div>

                  {selectedTrayUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = replaceImageSrcAtIndex(activeHtmlValue, img.index, selectedTrayUrl);
                        updateNodeProps(node.id, { [activeHtmlKey]: updated });
                        setStatusMsg(`Assigned selected image to .${img.className || `img#${img.index + 1}`}`);
                      }}
                      style={{
                        padding: "4px 6px",
                        fontSize: "10px",
                        fontWeight: 700,
                        borderRadius: "5px",
                        border: "1px solid #a5b4fc",
                        background: "#eef2ff",
                        color: "#4338ca",
                        cursor: "pointer",
                      }}
                    >
                      Assign
                    </button>
                  )}

                  <label
                    style={{
                      padding: "4px 7px",
                      fontSize: "10px",
                      fontWeight: 600,
                      borderRadius: "5px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      color: "#334155",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleSingleImageUpload(img.index, f);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>

                  {img.src && (
                    <button
                      type="button"
                      title="Clear src"
                      onClick={() => {
                        const updated = replaceImageSrcAtIndex(activeHtmlValue, img.index, "");
                        updateNodeProps(node.id, { [activeHtmlKey]: updated });
                      }}
                      style={{
                        padding: "4px 6px",
                        fontSize: "10px",
                        fontWeight: 700,
                        borderRadius: "5px",
                        border: "1px solid #fecaca",
                        background: "#fef2f2",
                        color: "#dc2626",
                        cursor: "pointer",
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
