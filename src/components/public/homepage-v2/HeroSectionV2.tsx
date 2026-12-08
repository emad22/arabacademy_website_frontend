"use client";

import { useState, useEffect } from "react";
import { Link } from "@/i18n/navigation";
import Image from "next/image";

const ROTATING_WORDS = ["for work", "for travel", "for the Quran", "for family"];

export default function HeroSectionV2() {
  const [wordIndex, setWordIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
        setFade(true);
      }, 250);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative overflow-hidden bg-[#11161D] text-white pt-10 pb-16 lg:pt-14 lg:pb-20 border-b border-white/5">
      {/* Ambient Rose Radial Glow Effect matching Figma */}
      <div 
        className="absolute top-0 right-1/4 -translate-y-1/3 w-[600px] h-[600px] rounded-full pointer-events-none blur-[120px] opacity-25"
        style={{ background: "radial-gradient(circle, #BF6A7D 0%, rgba(191,106,125,0) 70%)" }}
      />
      <div 
        className="absolute -bottom-20 left-10 w-[400px] h-[400px] rounded-full pointer-events-none blur-[100px] opacity-15"
        style={{ background: "radial-gradient(circle, #9C2444 0%, rgba(156,36,68,0) 70%)" }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Left Column: Headline, Rotator, Description & CTAs */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            {/* Live Eyebrow Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              <span className="text-[11px] font-semibold tracking-widest uppercase text-gray-300">
                Online Courses · Live 1-on-1
              </span>
            </div>

            {/* Main Headline with Italic Serif Rotator */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
              Learn Arabic online{" "}
              <span
                className={`inline-block font-serif italic font-normal text-[#E28292] transition-opacity duration-300 ${
                  fade ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
                }`}
              >
                {ROTATING_WORDS[wordIndex]}
              </span>
            </h1>

            {/* Subhead */}
            <p className="text-base sm:text-lg text-gray-300/90 max-w-2xl leading-relaxed mx-auto lg:mx-0 font-normal">
              Start your journey to fluency with live, one-to-one online Arabic courses in Modern Standard Arabic and Egyptian Arabic — for kids, teens and adults, available 24/7 for all levels, beginner to advanced.
            </p>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <div className="flex flex-col items-center sm:items-start">
                <Link
                  href="/appointment-plus?service=free-lesson"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 text-sm font-semibold text-white bg-[#9C2444] hover:bg-[#831e39] rounded-lg shadow-lg shadow-[#9C2444]/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  Book a free lesson
                </Link>
                <span className="text-[11px] text-gray-400 mt-1.5">
                  30 min with a native teacher · free
                </span>
              </div>

              <Link
                href="/courses"
                className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 text-sm font-semibold text-white bg-white/5 hover:bg-white/10 border border-white/15 rounded-lg transition-all"
              >
                Explore courses
              </Link>
            </div>

            {/* Social Trust Proof with Avatars */}
            <div className="pt-4 flex items-center justify-center lg:justify-start gap-3">
              <div className="flex -space-x-2 overflow-hidden">
                <Image
                  src="/images/user/user-01.jpg"
                  alt="Student"
                  width={32}
                  height={32}
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-[#11161D] object-cover"
                />
                <Image
                  src="/images/user/user-02.jpg"
                  alt="Student"
                  width={32}
                  height={32}
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-[#11161D] object-cover"
                />
                <Image
                  src="/images/user/user-03.jpg"
                  alt="Student"
                  width={32}
                  height={32}
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-[#11161D] object-cover"
                />
                <Image
                  src="/images/user/user-04.jpg"
                  alt="Student"
                  width={32}
                  height={32}
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-[#11161D] object-cover"
                />
              </div>
              <span className="text-xs text-gray-300 font-medium">
                <strong className="text-white font-semibold">100+ institutions</strong> trust Arab Academy worldwide
              </span>
            </div>
          </div>

          {/* Right Column: Hero Visual Showcase Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none rounded-2xl overflow-hidden border border-white/10 bg-[#161D26] shadow-2xl">
              
              {/* Floating Top Badge */}
              <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-xs text-white">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-medium">Live now · 1,240 learners in class</span>
              </div>

              {/* Student Image */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-800">
                <Image
                  src="/images/hero/arabacademy_hero_student.png"
                  alt="Arab Academy Student"
                  fill
                  priority
                  className="object-cover object-center"
                />
                {/* Gradient vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#161D26] via-transparent to-black/30" />
              </div>

              {/* Floating Level Status Card */}
              <div className="p-4 sm:p-5 bg-[#161D26] border-t border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-400 font-medium">Your progress path</div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#BF6A7D]/20 text-[#E28292] text-xs font-semibold">
                    <span>A2 → B1 in 12 weeks</span>
                  </div>
                </div>

                {/* Sub Program Chips Strip */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 text-[11px] text-gray-300">
                  <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 whitespace-nowrap">
                    Modern Standard Arabic
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 whitespace-nowrap">
                    Egyptian Arabic
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 whitespace-nowrap">
                    ALPT Test
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom 3 Quick-Feature Highlight Cards (from Figma) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-12 mt-12 border-t border-white/10">
          <Link
            href="/courses"
            className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 transition-all group"
          >
            <div className="w-10 h-10 rounded-lg bg-[#9C2444]/20 border border-[#9C2444]/30 flex items-center justify-center text-rose-300 shrink-0 group-hover:scale-105 transition-transform">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <div className="text-sm font-semibold text-white group-hover:text-rose-200 transition-colors">
                Online courses
              </div>
              <div className="text-xs text-gray-400">
                MSA · Egyptian · Teens · Kids
              </div>
            </div>
          </Link>

          <Link
            href="/alpt"
            className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 transition-all group"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-300 shrink-0 group-hover:scale-105 transition-transform">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
            <div>
              <div className="text-sm font-semibold text-white group-hover:text-emerald-200 transition-colors">
                ALPT test
              </div>
              <div className="text-xs text-gray-400">
                Certify your Arabic level
              </div>
            </div>
          </Link>

          <Link
            href="/arabic-in-cairo"
            className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 transition-all group"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-300 shrink-0 group-hover:scale-105 transition-transform">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <div className="text-sm font-semibold text-white group-hover:text-amber-200 transition-colors">
                Onsite in Cairo
              </div>
              <div className="text-xs text-gray-400">
                Immersion at Garden City
              </div>
            </div>
          </Link>
        </div>

      </div>
    </section>
  );
}
