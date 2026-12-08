"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import Image from "next/image";

import type {
  CourseLevelItem as LevelCourse,
  CoursesProgram as ProgramDetail,
  CoursesMegaSettings,
} from "@/types/menu";
import { DEFAULT_COURSES_MEGA } from "@/types/menu";

export type { CoursesMegaSettings };

// ─── Static fallback (used when no settings prop is provided) ─────────────────

const STATIC_SETTINGS: CoursesMegaSettings = DEFAULT_COURSES_MEGA;


// ─── Component ────────────────────────────────────────────────────────────────

export default function CoursesMegaMenu({
  onClose,
  containerRef,
  settings,
}: {
  onClose: () => void;
  containerRef: React.RefObject<HTMLElement | null>;
  settings?: CoursesMegaSettings;
}) {
  const d = settings ?? STATIC_SETTINGS;
  const programs = d.programs && d.programs.length > 0 ? d.programs : STATIC_SETTINGS.programs;
  const [activeTab, setActiveTab] = useState<string>(programs[0]?.id ?? "msa");
  const currentProgram = programs.find((p) => p.id === activeTab) ?? programs[0];

  return (
    <div
      className="fixed left-0 right-0 z-50 mt-1 pointer-events-auto"
      style={{
        top: containerRef.current
          ? containerRef.current.getBoundingClientRect().bottom
          : 80,
      }}
    >
      {/* Invisible backdrop to dismiss when clicking outside */}
      <div className="fixed inset-0 -z-10 bg-black/10" onClick={onClose} />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200/80 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">

          {/* Main 3-Column Content Layout */}
          <div className="p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">

            {/* Left Column: Online Programs (dynamic tabs) */}
            <div className="lg:col-span-3 space-y-2 border-b lg:border-b-0 lg:border-r border-gray-100 pb-6 lg:pb-0 lg:pr-6">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3 px-3">
                Online Programs
              </span>

              {programs.map((prog) => (
                <button
                  key={prog.id}
                  type="button"
                  onMouseEnter={() => setActiveTab(prog.id)}
                  onClick={() => setActiveTab(prog.id)}
                  className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between group ${
                    activeTab === prog.id
                      ? "bg-[#FFF1F3] border border-[#BF6A7D]/30 shadow-2xs"
                      : "hover:bg-gray-50 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${
                      activeTab === prog.id ? "bg-[#9C2444] text-white" : "bg-gray-100 text-gray-600"
                    }`}>
                      {prog.emoji ?? "📚"}
                    </div>
                    <div>
                      <div className={`text-xs font-bold ${
                        activeTab === prog.id ? "text-[#9C2444]" : "text-gray-900"
                      }`}>
                        {prog.title}
                      </div>
                      <div className="text-[11px] text-gray-400">{prog.subtitle}</div>
                    </div>
                  </div>
                  {activeTab === prog.id && (
                    <span className="text-[#9C2444] text-xs font-bold">›</span>
                  )}
                </button>
              ))}
            </div>

            {/* Center Column: Program Levels Deep-Dive */}
            <div className="lg:col-span-6 space-y-6">

              {/* Program Header */}
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-bold text-gray-900">
                    {currentProgram.title}
                  </h3>
                  {currentProgram.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200/80 text-[10px] font-bold text-[#9C2444]">
                      {currentProgram.badge}
                    </span>
                  )}
                </div>
                {currentProgram.description && (
                  <p className="text-xs text-gray-500 mt-1">
                    {currentProgram.description}
                  </p>
                )}
              </div>

              {/* 3 Level Columns */}
              <div className="grid grid-cols-3 gap-5">

                {/* BEGINNER */}
                <div className="space-y-3">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Beginner
                  </span>
                  <div className="space-y-2.5">
                    {currentProgram.beginner.map((c, i) => (
                      <Link
                        key={i}
                        href={c.link as any}
                        onClick={onClose}
                        className="block group"
                      >
                        <div className="text-xs font-bold text-[#9C2444] group-hover:underline">
                          {c.code}
                        </div>
                        <div className="text-[11px] text-gray-600 leading-tight">
                          {c.name}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* INTERMEDIATE */}
                <div className="space-y-3">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Intermediate
                  </span>
                  <div className="space-y-2.5">
                    {currentProgram.intermediate.map((c, i) => (
                      <Link
                        key={i}
                        href={c.link as any}
                        onClick={onClose}
                        className="block group"
                      >
                        <div className="text-xs font-bold text-[#9C2444] group-hover:underline">
                          {c.code}
                        </div>
                        <div className="text-[11px] text-gray-600 leading-tight">
                          {c.name}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* ADVANCED */}
                <div className="space-y-3">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Advanced
                  </span>
                  <div className="space-y-2.5">
                    {currentProgram.advanced.map((c, i) => (
                      <Link
                        key={i}
                        href={c.link as any}
                        onClick={onClose}
                        className="block group"
                      >
                        <div className="text-xs font-bold text-[#9C2444] group-hover:underline">
                          {c.code}
                        </div>
                        <div className="text-[11px] text-gray-600 leading-tight">
                          {c.name}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

              </div>

              {/* View all link */}
              <div className="pt-2">
                <Link
                  href={currentProgram.viewAllLink as any}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9C2444] hover:underline"
                >
                  <span>{currentProgram.viewAllText}</span>
                </Link>
              </div>

            </div>

            {/* Right Column: More Ways to Learn & Promo Card */}
            <div className="lg:col-span-3 space-y-4 border-t lg:border-t-0 lg:border-l border-gray-100 pt-6 lg:pt-0 lg:pl-6 flex flex-col justify-between">

              <div className="space-y-3">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 px-1">
                  More Ways to Learn
                </span>

                {/* ALPT Test */}
                <Link
                  href={d.alpt_link as any}
                  onClick={onClose}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 text-sm shrink-0">
                    🎖️
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900 group-hover:text-[#9C2444] transition-colors">
                      ALPT test
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Certify your Arabic level
                    </div>
                  </div>
                </Link>

                {/* Learn in Cairo */}
                <Link
                  href={d.cairo_link as any}
                  onClick={onClose}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 text-sm shrink-0">
                    📍
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900 group-hover:text-[#9C2444] transition-colors">
                      Learn in Cairo
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Onsite courses, in person
                    </div>
                  </div>
                </Link>
              </div>

              {/* Promo Card with Image */}
              <div className="relative rounded-xl overflow-hidden bg-gray-900 text-white p-4 shadow-md">
                <Image
                  src={d.promo_image || "/images/cards/card-01.jpg"}
                  alt={d.promo_title}
                  fill
                  className="object-cover opacity-35"
                />
                <div className="relative z-10 space-y-2">
                  <div className="text-xs font-bold text-white">
                    {d.promo_title}
                  </div>
                  <p className="text-[11px] text-gray-200 leading-tight">
                    {d.promo_desc}
                  </p>
                  <Link
                    href={d.promo_btn_link as any}
                    onClick={onClose}
                    className="inline-block mt-1 py-1.5 px-3 text-[11px] font-bold text-white bg-[#9C2444] hover:bg-[#831e39] rounded-lg shadow-sm transition-all"
                  >
                    {d.promo_btn_text}
                  </Link>
                </div>
              </div>

            </div>

          </div>

          {/* Bottom Bar matching Figma */}
          <div className="bg-gray-50 border-t border-gray-100 px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-[10px] font-bold">
                ⓘ
              </span>
              <span>{d.bottom_tip}</span>
            </div>

            <div className="flex items-center gap-4 font-semibold">
              <Link href={d.bottom_pricing_link as any} onClick={onClose} className="hover:text-gray-900 transition-colors">
                Compare plans &amp; pricing →
              </Link>
              <Link href={d.bottom_all_link as any} onClick={onClose} className="text-[#9C2444] hover:underline">
                Browse all courses →
              </Link>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
