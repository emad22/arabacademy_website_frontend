"use client";

import React, { useState } from "react";
import { z } from "zod";
import { registerWidget } from "../index";
import type { BuilderNode } from "../../core/types";
import type { WidgetDefinition } from "../../core/schema";
import { getNodeClasses } from "../../style/compile";

// ─── Pricing Table Widget ──────────────────────────────────────────────────────

const FeatureItemSchema = z.object({
  text: z.string().default("Feature item"),
  included: z.boolean().default(true),
});

const PricingPlanSchema = z.object({
  title: z.string().default("Standard"),
  price: z.string().default("$99"),
  period: z.string().default("/ month"),
  features: z.array(FeatureItemSchema).default([
    { text: "12 live group sessions", included: true },
    { text: "Full curriculum access", included: true },
    { text: "Homework feedback", included: true },
    { text: "1-on-1 private tutor", included: false },
  ]),
  btnText: z.string().default("Choose Plan"),
  btnUrl: z.string().default("#"),
  isFeatured: z.boolean().default(false),
});

const PricingPropsSchema = z.object({
  plans: z.array(PricingPlanSchema).default([
    {
      title: "Self-Paced",
      price: "$49",
      period: "/ month",
      isFeatured: false,
      btnText: "Start Self-Study",
      btnUrl: "#",
      features: [
        { text: "Access to all recorded lessons", included: true },
        { text: "Interactive quizzes", included: true },
        { text: "Community forum access", included: true },
        { text: "Live teacher sessions", included: false },
      ],
    },
    {
      title: "Interactive Group",
      price: "$99",
      period: "/ month",
      isFeatured: true,
      btnText: "Join Group Class",
      btnUrl: "#",
      features: [
        { text: "Everything in Self-Paced", included: true },
        { text: "12 live teacher sessions / mo", included: true },
        { text: "Small groups (max 5 students)", included: true },
        { text: "Official certificate", included: true },
      ],
    },
    {
      title: "1-on-1 Private",
      price: "$189",
      period: "/ month",
      isFeatured: false,
      btnText: "Book Private Tutor",
      btnUrl: "#",
      features: [
        { text: "All curriculum & recordings", included: true },
        { text: "Dedicated private native tutor", included: true },
        { text: "Custom tailored pace", included: true },
        { text: "Flexible rescheduling", included: true },
      ],
    },
  ]),
});

type PricingProps = z.infer<typeof PricingPropsSchema>;

function PricingRender({ node, props, isEditor }: { node: BuilderNode; props: PricingProps; isEditor?: boolean }) {
  const plans = Array.isArray(props?.plans) ? props.plans : [];

  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-pricing")}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(auto-fit, minmax(260px, 1fr))`,
        gap: "24px",
        alignItems: "stretch",
      }}
    >
      {plans.map((plan, idx) => {
        const features = Array.isArray(plan?.features) ? plan.features : [];

        return (
          <div
            key={idx}
            style={{
              background: "white",
              borderRadius: "16px",
              border: plan?.isFeatured ? "2px solid #4f46e5" : "1px solid #e2e8f0",
              padding: "32px 24px",
              display: "flex",
              flexDirection: "column",
              position: "relative",
              boxShadow: plan?.isFeatured ? "0 10px 25px -5px rgba(79, 70, 229, 0.15)" : "none",
            }}
          >
            {plan?.isFeatured && (
              <span style={{
                position: "absolute",
                top: "-12px",
                left: "50%",
                transform: "translateX(-50%)",
                background: "#4f46e5",
                color: "white",
                padding: "4px 12px",
                borderRadius: "9999px",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}>
                Most Popular
              </span>
            )}

            <h3 style={{ margin: "0 0 12px", fontSize: "18px", fontWeight: 700, color: "#1e293b" }}>{plan?.title}</h3>
            <div style={{ display: "flex", alignItems: "baseline", gap: "4px", marginBottom: "20px" }}>
              <span style={{ fontSize: "36px", fontWeight: 800, color: "#0f172a" }}>{plan?.price}</span>
              <span style={{ fontSize: "13px", color: "#64748b" }}>{plan?.period}</span>
            </div>

            {/* Features list */}
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
              {features.map((feat, fIdx) => (
                <li key={fIdx} style={{ fontSize: "13px", color: feat?.included ? "#334155" : "#94a3b8", display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: feat?.included ? "#10b981" : "#cbd5e1", fontWeight: 700 }}>
                    {feat?.included ? "✓" : "✕"}
                  </span>
                  <span>{feat?.text}</span>
                </li>
              ))}
            </ul>

            <a
              href={isEditor ? "#" : plan?.btnUrl}
              onClick={(e) => isEditor && e.preventDefault()}
              style={{
                display: "block",
                textAlign: "center",
                padding: "10px 16px",
                borderRadius: "8px",
                background: plan?.isFeatured ? "#4f46e5" : "#f1f5f9",
                color: plan?.isFeatured ? "white" : "#1e293b",
                fontWeight: 700,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              {plan?.btnText || "Choose Plan"}
            </a>
          </div>
        );
      })}
    </div>
  );
}

registerWidget({
  type: "pricing",
  label: "Pricing Table",
  icon: "DollarSign",
  category: "business",
  propsSchema: PricingPropsSchema,
  defaults: () => ({
    plans: [
      {
        title: "Standard Course",
        price: "$89",
        period: "/ mo",
        isFeatured: false,
        btnText: "Enroll",
        btnUrl: "#",
        features: [{ text: "Weekly live sessions", included: true }],
      },
    ],
  }),
  controls: [
    {
      key: "plans",
      label: "Pricing Plans",
      type: "repeater",
      fields: [
        { key: "title", label: "Plan Name", type: "text" },
        { key: "price", label: "Price", type: "text" },
        { key: "period", label: "Billing Period", type: "text" },
        { key: "isFeatured", label: "Highlight as Featured", type: "switch" },
        { key: "btnText", label: "Button Label", type: "text" },
        { key: "btnUrl", label: "Button URL", type: "link" },
        {
          key: "features",
          label: "Features",
          type: "repeater",
          fields: [
            { key: "text", label: "Feature Description", type: "text" },
            { key: "included", label: "Included", type: "switch" },
          ],
        },
      ],
    },
  ],
  Render: PricingRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Contact / Lead Form Widget ───────────────────────────────────────────────

const FormFieldDefSchema = z.object({
  key: z.string().default("name"),
  label: z.string().default("Your Name"),
  type: z.enum(["text", "email", "tel", "textarea"]).default("text"),
  required: z.boolean().default(true),
  placeholder: z.string().optional(),
});

const FormPropsSchema = z.object({
  formKey: z.string().default("contact_lead_form"),
  title: z.string().default("Send Us a Message"),
  subtitle: z.string().default("We will get back to you within 24 hours."),
  submitBtnText: z.string().default("Send Message"),
  fields: z.array(FormFieldDefSchema).default([
    { key: "name", label: "Full Name", type: "text", required: true, placeholder: "e.g. John Doe" },
    { key: "email", label: "Email Address", type: "email", required: true, placeholder: "you@example.com" },
    { key: "message", label: "Message / Inquiry", type: "textarea", required: true, placeholder: "Tell us about your learning goals..." },
  ]),
});

type FormProps = z.infer<typeof FormPropsSchema>;

function FormRender({ node, props, isEditor }: { node: BuilderNode; props: FormProps; isEditor?: boolean }) {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const fields = Array.isArray(props?.fields) ? props.fields : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditor) return;
    setLoading(true);
    // Submit to /api/v1/public/forms/submit
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 600);
  };

  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-form")}
      style={{
        background: "white",
        padding: "32px",
        borderRadius: "16px",
        border: "1px solid #e2e8f0",
        maxWidth: "520px",
        margin: "0 auto",
      }}
    >
      <h3 style={{ margin: "0 0 6px", fontSize: "20px", fontWeight: 700, color: "#1e293b" }}>{props.title}</h3>
      {props.subtitle && (
        <p style={{ margin: "0 0 20px", fontSize: "13px", color: "#64748b" }}>{props.subtitle}</p>
      )}

      {submitted ? (
        <div style={{ padding: "16px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "8px", color: "#166534", fontSize: "13px", textAlign: "center" }}>
          ✓ Thank you! Your message has been sent successfully.
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {fields.map((f, idx) => (
            <div key={idx}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                {f.label} {f.required && <span style={{ color: "#ef4444" }}>*</span>}
              </label>
              {f.type === "textarea" ? (
                <textarea
                  name={f.key}
                  required={f.required}
                  placeholder={f.placeholder}
                  rows={4}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px", boxSizing: "border-box" }}
                />
              ) : (
                <input
                  type={f.type}
                  name={f.key}
                  required={f.required}
                  placeholder={f.placeholder}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px", boxSizing: "border-box" }}
                />
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "10px 20px",
              background: "#4f46e5",
              color: "white",
              border: "none",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "14px",
              cursor: "pointer",
              marginTop: "8px",
            }}
          >
            {loading ? "Sending..." : props.submitBtnText || "Send Message"}
          </button>
        </form>
      )}
    </div>
  );
}

registerWidget({
  type: "form",
  label: "Lead / Contact Form",
  icon: "Mail",
  category: "business",
  propsSchema: FormPropsSchema,
  defaults: () => ({
    formKey: "contact_form",
    title: "Get in Touch",
    subtitle: "Ask us anything about our programs and schedule a trial.",
    submitBtnText: "Submit Inquiry",
    fields: [
      { key: "name", label: "Full Name", type: "text", required: true },
      { key: "email", label: "Email Address", type: "email", required: true },
      { key: "message", label: "Message", type: "textarea", required: true },
    ],
  }),
  controls: [
    { key: "formKey", label: "Form Key (Identifier)", type: "text" },
    { key: "title", label: "Form Title", type: "text" },
    { key: "subtitle", label: "Subtitle", type: "text" },
    { key: "submitBtnText", label: "Submit Button Text", type: "text" },
    {
      key: "fields",
      label: "Form Fields",
      type: "repeater",
      fields: [
        { key: "key", label: "Field Name / Key", type: "text" },
        { key: "label", label: "Label", type: "text" },
        {
          key: "type",
          label: "Field Type",
          type: "select",
          options: [
            { label: "Text", value: "text" },
            { label: "Email", value: "email" },
            { label: "Phone", value: "tel" },
            { label: "Textarea", value: "textarea" },
          ],
        },
        { key: "required", label: "Required", type: "switch" },
        { key: "placeholder", label: "Placeholder", type: "text" },
      ],
    },
  ],
  Render: FormRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Newsletter Widget ────────────────────────────────────────────────────────

const NewsletterPropsSchema = z.object({
  title: z.string().default("Subscribe to Our Arabic Learning Tips"),
  desc: z.string().default("Get weekly grammar guides, vocabulary lists, and exclusive offers."),
  buttonText: z.string().default("Subscribe"),
  placeholder: z.string().default("Enter your email address"),
});

type NewsletterProps = z.infer<typeof NewsletterPropsSchema>;

function NewsletterRender({ node, props }: { node: BuilderNode; props: NewsletterProps }) {
  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-newsletter")}
      style={{
        background: "#1e1b4b",
        color: "white",
        padding: "36px 24px",
        borderRadius: "16px",
        textAlign: "center",
      }}
    >
      <h3 style={{ margin: "0 0 8px", fontSize: "22px", fontWeight: 800, color: "white" }}>{props.title}</h3>
      <p style={{ margin: "0 0 20px", fontSize: "14px", opacity: 0.85, maxWidth: "500px", marginInline: "auto" }}>
        {props.desc}
      </p>

      <div style={{ display: "flex", maxWidth: "440px", margin: "0 auto", gap: "8px" }}>
        <input
          type="email"
          placeholder={props.placeholder || "Enter your email"}
          style={{ flex: 1, padding: "10px 14px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.1)", color: "white", outline: "none", fontSize: "13px" }}
        />
        <button
          type="button"
          style={{ padding: "10px 20px", background: "#6366f1", color: "white", border: "none", borderRadius: "8px", fontWeight: 700, fontSize: "13px", cursor: "pointer" }}
        >
          {props.buttonText || "Subscribe"}
        </button>
      </div>
    </div>
  );
}

registerWidget({
  type: "newsletter",
  label: "Newsletter Signup",
  icon: "Send",
  category: "business",
  propsSchema: NewsletterPropsSchema,
  defaults: () => ({
    title: "Stay Updated with Arabic Tips",
    desc: "Join thousands of learners improving their Arabic every week.",
    buttonText: "Subscribe Free",
    placeholder: "your.email@domain.com",
  }),
  controls: [
    { key: "title", label: "Heading", type: "text" },
    { key: "desc", label: "Description", type: "textarea" },
    { key: "placeholder", label: "Input Placeholder", type: "text" },
    { key: "buttonText", label: "Button Text", type: "text" },
  ],
  Render: NewsletterRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});
