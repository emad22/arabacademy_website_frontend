import React from "react";

// ── FAQ Section ──────────────────────────────────────────────────────────────
export function FaqSection({ content }: { content: any }) {
  return (
    <section className="py-16 bg-white dark:bg-gray-950">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {content?.title && (
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{content.title}</h2>
          </div>
        )}
        <div className="space-y-4">
          {(content?.items || []).map((item: any, i: number) => (
            <details key={i} className="group border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
              <summary className="flex items-center justify-between px-6 py-4 cursor-pointer bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <span className="font-semibold text-gray-900 dark:text-white">{item.q}</span>
                <span className="text-2xl text-gray-400 group-open:rotate-45 transition-transform duration-200">+</span>
              </summary>
              <div className="px-6 py-4 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-950">
                {item.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Stats Section ─────────────────────────────────────────────────────────────
export function StatsSection({ content }: { content: any }) {
  return (
    <section className="py-16 bg-brand-600 dark:bg-brand-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {content?.title && (
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white">{content.title}</h2>
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {(content?.items || []).map((item: any, i: number) => (
            <div key={i} className="text-center">
              <div className="text-4xl md:text-5xl font-black text-white mb-2">{item.value}</div>
              <div className="text-brand-200 font-medium">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Video Section ─────────────────────────────────────────────────────────────
export function VideoSection({ content }: { content: any }) {
  if (!content?.youtube_url) return null;
  return (
    <section className="py-16 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {content?.title && (
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{content.title}</h2>
          </div>
        )}
        <div className="aspect-video rounded-2xl overflow-hidden shadow-2xl">
          <iframe
            src={content.youtube_url}
            title={content.title || "Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
          />
        </div>
        {content?.caption && (
          <p className="text-center text-gray-500 mt-4 text-sm">{content.caption}</p>
        )}
      </div>
    </section>
  );
}

import { sanitizeHtml } from "@/lib/sanitize";

// ── Rich Text Section ─────────────────────────────────────────────────────────
export function RichTextSection({ content }: { content: any }) {
  const widthClass = content?.max_width === "full" ? "max-w-full" : content?.max_width === "wide" ? "max-w-5xl" : "max-w-3xl";
  return (
    <section className="py-16 bg-white dark:bg-gray-950">
      <div className={`${widthClass} mx-auto px-4 sm:px-6`}>
        <div
          className="prose prose-lg dark:prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(content?.content || "") }}
        />
      </div>
    </section>
  );
}

// ── Contact Section ───────────────────────────────────────────────────────────
export function ContactSection({ content }: { content: any }) {
  return (
    <section className="py-16 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          {content?.title && <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">{content.title}</h2>}
          {content?.subtitle && <p className="text-gray-600 dark:text-gray-400">{content.subtitle}</p>}
        </div>
        <div className="grid md:grid-cols-2 gap-8">
          {/* Contact Form */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Send Us a Message</h3>
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">First Name</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
                <input type="email" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone / WhatsApp</label>
                <input type="tel" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Message</label>
                <textarea rows={4} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none" />
              </div>
              <button type="submit" className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-colors">
                Send Message
              </button>
            </form>
          </div>
          {/* Info */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Contact Information</h3>
              <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-3"><span className="text-xl">📍</span><span>Garden City, Cairo, Egypt</span></div>
                <div className="flex items-center gap-3"><span className="text-xl">📞</span><span>+20 2 2792 7428</span></div>
                <div className="flex items-center gap-3"><span className="text-xl">💬</span><span>WhatsApp: +1-888-272-2268</span></div>
                <div className="flex items-center gap-3"><span className="text-xl">📧</span><span>info@arabacademy.com</span></div>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Office Hours</h3>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex justify-between"><span>Sunday – Thursday</span><span className="font-semibold">9:00 AM – 5:00 PM</span></div>
                <div className="flex justify-between"><span>Friday – Saturday</span><span className="font-semibold text-red-500">Closed</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Team Section ──────────────────────────────────────────────────────────────
export function TeamSection({ content }: { content: any }) {
  return (
    <section className="py-16 bg-white dark:bg-gray-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          {content?.title && <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">{content.title}</h2>}
          {content?.subtitle && <p className="text-gray-600 dark:text-gray-400">{content.subtitle}</p>}
        </div>
        <div className="text-center">
          <a href="/teachers" className="inline-flex items-center gap-2 px-8 py-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-colors text-lg">
            Meet Our Teachers →
          </a>
        </div>
      </div>
    </section>
  );
}

// ── Gallery Section ───────────────────────────────────────────────────────────
export function GallerySection({ content }: { content: any }) {
  const cols = parseInt(content?.columns || "3");
  const images: string[] = content?.images || [];
  if (images.length === 0) return null;
  return (
    <section className="py-16 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {content?.title && (
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{content.title}</h2>
          </div>
        )}
        <div className={`grid grid-cols-1 sm:grid-cols-${Math.min(cols, 3)} gap-4`}>
          {images.map((src, i) => (
            <div key={i} className="aspect-video rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-700">
              <img src={src} alt={`Gallery ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Partners Section ──────────────────────────────────────────────────────────
export function PartnersSection({ content }: { content: any }) {
  return (
    <section className="py-12 bg-white dark:bg-gray-950 border-y border-gray-100 dark:border-gray-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {content?.title && (
          <div className="text-center mb-8">
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">{content.title}</p>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-center gap-8 opacity-60">
          {["US Dept. of State", "Georgetown University", "American University", "Al-Jazeera", "United Nations"].map((name, i) => (
            <div key={i} className="px-6 py-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
              <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">{name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Pricing Section ───────────────────────────────────────────────────────────
export function PricingSection({ content }: { content: any }) {
  return (
    <section className="py-16 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          {content?.title && <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">{content.title}</h2>}
          {content?.subtitle && <p className="text-gray-600 dark:text-gray-400">{content.subtitle}</p>}
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: "Starter", price: "$49", period: "/month", features: ["4 sessions/month", "1-on-1 lessons", "All levels"], highlighted: false },
            { name: "Standard", price: "$89", period: "/month", features: ["8 sessions/month", "1-on-1 lessons", "All levels", "Progress reports"], highlighted: true },
            { name: "Intensive", price: "$149", period: "/month", features: ["16 sessions/month", "1-on-1 lessons", "All levels", "Progress reports", "Exam prep"], highlighted: false },
          ].map((plan, i) => (
            <div key={i} className={`rounded-2xl p-8 ${plan.highlighted ? "bg-brand-600 text-white shadow-2xl scale-105" : "bg-white dark:bg-gray-800 shadow-sm"}`}>
              <h3 className={`text-xl font-bold mb-2 ${plan.highlighted ? "text-white" : "text-gray-900 dark:text-white"}`}>{plan.name}</h3>
              <div className="mb-6">
                <span className={`text-4xl font-black ${plan.highlighted ? "text-white" : "text-brand-600"}`}>{plan.price}</span>
                <span className={plan.highlighted ? "text-brand-200" : "text-gray-500 dark:text-gray-400"}>{plan.period}</span>
              </div>
              <ul className="space-y-2 mb-8">
                {plan.features.map((f, fi) => (
                  <li key={fi} className={`flex items-center gap-2 text-sm ${plan.highlighted ? "text-white/90" : "text-gray-600 dark:text-gray-300"}`}>
                    <span>✓</span> {f}
                  </li>
                ))}
              </ul>
              <a href="/courses" className={`block text-center py-3 px-6 rounded-xl font-bold transition-colors ${plan.highlighted ? "bg-white text-brand-600 hover:bg-brand-50" : "bg-brand-600 text-white hover:bg-brand-700"}`}>
                Get Started
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
