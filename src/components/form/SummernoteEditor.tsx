"use client";

import { useEffect, useRef, useState } from "react";

interface SummernoteEditorProps {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
  height?: number;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    $: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jQuery: any;
  }
}

export default function SummernoteEditor({
  value,
  onChange,
  placeholder = "Write your article content here...",
  height = 420,
}: SummernoteEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [isReady, setIsReady] = useState(false);
  const isUpdatingRef = useRef(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let isMounted = true;

    // 1. Load Summernote CSS
    const cssId = "summernote-lite-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://cdn.jsdelivr.net/npm/summernote@0.9.0/dist/summernote-lite.min.css";
      document.head.appendChild(link);
    }

    // Helper to load script sequentially
    const loadScript = (id: string, src: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (document.getElementById(id)) {
          resolve();
          return;
        }
        const script = document.createElement("script");
        script.id = id;
        script.src = src;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.body.appendChild(script);
      });
    };

    const initScripts = async () => {
      try {
        if (!window.jQuery) {
          await loadScript("jquery-cdn-script", "https://code.jquery.com/jquery-3.7.1.min.js");
        }
        if (!window.jQuery?.fn?.summernote) {
          await loadScript("summernote-cdn-script", "https://cdn.jsdelivr.net/npm/summernote@0.9.0/dist/summernote-lite.min.js");
        }
        if (isMounted) {
          setIsReady(true);
        }
      } catch (err) {
        console.error("Error loading Summernote:", err);
      }
    };

    initScripts();

    return () => {
      isMounted = false;
    };
  }, []);

  // Initialize Summernote when scripts are ready
  useEffect(() => {
    if (!isReady || !editorRef.current || !window.$) return;

    const $ = window.$;
    const $elem = $(editorRef.current);

    // If already initialized, destroy first
    try {
      if ($elem.data("summernote")) {
        $elem.summernote("destroy");
      }
    } catch {
      /* ignore */
    }

    $elem.summernote({
      placeholder,
      height,
      tabsize: 2,
      dialogsInBody: true,
      toolbar: [
        ["style", ["style"]],
        ["font", ["bold", "italic", "underline", "strikethrough", "superscript", "subscript", "clear"]],
        ["fontname", ["fontname"]],
        ["fontsize", ["fontsize"]],
        ["color", ["color"]],
        ["para", ["ul", "ol", "paragraph", "height"]],
        ["table", ["table"]],
        ["insert", ["link", "picture", "video", "hr"]],
        ["view", ["fullscreen", "codeview", "help"]],
      ],
      callbacks: {
        onChange: (contents: string) => {
          isUpdatingRef.current = true;
          onChangeRef.current(contents);
          setTimeout(() => {
            isUpdatingRef.current = false;
          }, 100);
        },
        onImageUpload: (files: File[]) => {
          // Upload images as base64 data URLs
          Array.from(files).forEach((file) => {
            const reader = new FileReader();
            reader.onload = (e) => {
              if (e.target?.result) {
                $elem.summernote("insertImage", e.target.result);
              }
            };
            reader.readAsDataURL(file);
          });
        },
      },
    });

    // Set initial value
    if (value) {
      $elem.summernote("code", value);
    }

    return () => {
      try {
        if ($elem.data("summernote")) {
          $elem.summernote("destroy");
        }
      } catch {
        /* ignore */
      }
    };
  }, [isReady]);

  // Sync external value changes when not actively typing
  useEffect(() => {
    if (!isReady || !editorRef.current || !window.$ || isUpdatingRef.current) return;
    const $ = window.$;
    const currentCode = $(editorRef.current).summernote("code");
    if (value !== undefined && value !== currentCode) {
      $(editorRef.current).summernote("code", value || "");
    }
  }, [value, isReady]);

  return (
    <div ref={containerRef} className="summernote-wrapper w-full">
      <style jsx global>{`
        .summernote-wrapper .note-editor.note-frame {
          border-radius: 0.75rem !important;
          border-color: #e5e7eb !important;
          overflow: hidden;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }
        .dark .summernote-wrapper .note-editor.note-frame {
          border-color: #374151 !important;
          background-color: #1f2937 !important;
        }
        .summernote-wrapper .note-toolbar {
          background-color: #f9fafb !important;
          border-bottom: 1px solid #e5e7eb !important;
          padding: 8px 10px !important;
        }
        .dark .summernote-wrapper .note-toolbar {
          background-color: #111827 !important;
          border-bottom-color: #374151 !important;
        }
        .summernote-wrapper .note-btn {
          background-color: #ffffff !important;
          border: 1px solid #d1d5db !important;
          border-radius: 0.375rem !important;
          color: #374151 !important;
          padding: 4px 8px !important;
          font-size: 13px !important;
        }
        .dark .summernote-wrapper .note-btn {
          background-color: #374151 !important;
          border-color: #4b5563 !important;
          color: #f3f4f6 !important;
        }
        .summernote-wrapper .note-btn:hover {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dark .summernote-wrapper .note-btn:hover {
          background-color: #4b5563 !important;
        }
        .summernote-wrapper .note-editable {
          background-color: #ffffff !important;
          color: #111827 !important;
          font-family: inherit;
          font-size: 15px;
          line-height: 1.6;
        }
        .dark .summernote-wrapper .note-editable {
          background-color: #1f2937 !important;
          color: #f9fafb !important;
        }
        .summernote-wrapper .note-statusbar {
          background-color: #f9fafb !important;
          border-top: 1px solid #e5e7eb !important;
        }
        .dark .summernote-wrapper .note-statusbar {
          background-color: #111827 !important;
          border-top-color: #374151 !important;
        }
      `}</style>

      {!isReady && (
        <div className="flex items-center justify-center p-8 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500 animate-pulse dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400">
          <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mr-3"></div>
          Loading Summernote Editor...
        </div>
      )}

      <textarea
        ref={editorRef}
        style={{ display: isReady ? "none" : "block" }}
        className="w-full p-4 border border-gray-200 rounded-xl hidden"
        defaultValue={value}
      />
    </div>
  );
}
