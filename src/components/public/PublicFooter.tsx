"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { MenuItemData } from "@/types/menu";

// Fallback items in case API is loading or empty
const FALLBACK_FOOTER_COLUMNS: MenuItemData[] = [
  {
    title: "Programs",
    children: [
      { title: "Modern Standard Arabic", url: "/courses/modern-standard-arabic" },
      { title: "Egyptian Colloquial", url: "/courses/egyptian-colloquial" },
      { title: "Kids & Teens Arabic", url: "/courses/kids-teens" },
      { title: "Islamic & Quranic Arabic", url: "/courses/quranic-arabic" },
      { title: "Arabic In Cairo Campus", url: "/arabic-in-cairo" },
    ],
  },
  {
    title: "Resources",
    children: [
      { title: "Free Arabic Lessons", url: "/resources/lessons" },
      { title: "Academy Blog", url: "/blog" },
      { title: "Demo Videos", url: "/resources/demo-videos" },
      { title: "ALPT Proficiency Test", url: "https://alpt.arabacademy.com", target: "_blank" },
      { title: "How It Works", url: "/how-it-works" },
    ],
  },
  {
    title: "Access",
    children: [
      { title: "Admin CMS Portal", url: "/signin" },
      { title: "AppointmentPlus Hub", url: "/appointment-plus" },
      { title: "Student Sign Up", url: "/signup" },
      { title: "Tuition & Pricing", url: "/pricing" },
    ],
  },
];

export default function PublicFooter() {
  const [columns, setColumns] = useState<MenuItemData[]>(FALLBACK_FOOTER_COLUMNS);
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

    const fetchFooterData = async () => {
      try {
        const [menuRes, settingsRes] = await Promise.allSettled([
          fetch(`${apiUrl}/api/v1/public/menus/footer_main`),
          fetch(`${apiUrl}/api/v1/public/settings`),
        ]);

        if (menuRes.status === "fulfilled" && menuRes.value.ok) {
          const menuJson = await menuRes.value.json();
          if (menuJson.success && Array.isArray(menuJson.data?.items) && menuJson.data.items.length > 0) {
            setColumns(menuJson.data.items);
          }
        }

        if (settingsRes.status === "fulfilled" && settingsRes.value.ok) {
          const settingsJson = await settingsRes.value.json();
          if (settingsJson.success && settingsJson.data) {
            setSettings(settingsJson.data);
          }
        }
      } catch {
        // Keep fallback gracefully
      }
    };

    fetchFooterData();
  }, []);

  const logoSrc = settings.logo_dark_url || "/images/logo/logo-dark.jpg";
  const contactEmail = settings.contact_email || "info@arabacademy.com";
  const contactPhone = settings.contact_phone || "+1 (800) 555-ARAB";
  const contactAddress = settings.contact_address || "Garden City, Cairo, Egypt";
  const copyrightText = settings.copyright_text || `© ${new Date().getFullYear()} Arab Academy. All Rights Reserved.`;

  return (
    <footer className="bg-gray-900 text-gray-300 pt-16 pb-12 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-gray-800">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <img
                src={logoSrc}
                alt="Arab Academy Logo"
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="text-sm text-gray-400 max-w-sm leading-relaxed">
              Arab Academy is the premier institution for learning Arabic online and at our historic Cairo immersion campus, serving students and global organizations since 1993.
            </p>
            <div className="text-xs text-gray-400 space-y-1">
              <p>📍 {contactAddress}</p>
              <p>📧 {contactEmail}</p>
              <p>📞 {contactPhone}</p>
            </div>
          </div>

          {/* Dynamic Navigation Columns */}
          {columns.map((col, idx) => {
            const hasChildren = Array.isArray(col.children) && col.children.length > 0;
            return (
              <div key={col.id || col.title || idx}>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
                  {col.title}
                </h4>
                {hasChildren ? (
                  <ul className="space-y-2.5 text-sm">
                    {col.children!.map((item, itemIdx) => {
                      const href = item.url || "#";
                      const isExternal = item.target === "_blank" || href.startsWith("http");

                      return (
                        <li key={item.id || item.title || itemIdx}>
                          {isExternal ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`hover:text-white transition-colors ${item.css_class || ""}`}
                            >
                              {item.title}
                            </a>
                          ) : (
                            <Link
                              href={href}
                              className={`hover:text-white transition-colors ${item.css_class || ""}`}
                            >
                              {item.title}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-400">{col.description || ""}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500 gap-4">
          <p>{copyrightText}</p>
          <div className="flex gap-6">
            <Link href="/terms" className="hover:text-gray-400">Terms and Conditions</Link>
            <Link href="/privacy" className="hover:text-gray-400">Privacy Policy</Link>
            <Link href="/contact" className="hover:text-gray-400">Contact Us</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
