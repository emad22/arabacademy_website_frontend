import React from "react";

export function safeHref(u?: string): string {
  const v = (u || "").trim();
  if (!v) return "#";
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(v)) return v;
  if (/^\/(?!\/)/.test(v)) return v;
  return "#";
}

export function SmartButton({
  content,
  prefix,
  className = "",
  defaultText,
  defaultUrl,
}: {
  content: any;
  prefix: string;
  className?: string;
  defaultText?: string;
  defaultUrl?: string;
}) {
  const text = content?.[`${prefix}_text`] ?? defaultText;
  if (!text) return null;
  const url = content?.[`${prefix}_url`] || defaultUrl || "#";
  const variant = content?.[`${prefix}_variant`] || "primary";
  const base = "inline-flex items-center justify-center px-6 py-3 text-sm font-bold transition-colors";
  const variants: Record<string, string> = {
    primary: "bg-brand-500 text-white hover:bg-brand-600 rounded-lg",
    secondary: "border border-brand-500 text-brand-500 hover:bg-brand-50 rounded-lg",
    ghost: "text-gray-700 hover:bg-gray-100 rounded-lg",
    custom: "",
  };

  const style: React.CSSProperties = {};
  if (content?.[`${prefix}_bg`]) style.backgroundColor = content[`${prefix}_bg`];
  if (content?.[`${prefix}_color`]) style.color = content[`${prefix}_color`];
  if (content?.[`${prefix}_radius`]) style.borderRadius = content[`${prefix}_radius`];

  return (
    <a
      href={safeHref(url)}
      target={content?.[`${prefix}_newtab`] ? "_blank" : undefined}
      rel={content?.[`${prefix}_newtab`] ? "noopener noreferrer" : undefined}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      style={style}
    >
      {text}
    </a>
  );
}
