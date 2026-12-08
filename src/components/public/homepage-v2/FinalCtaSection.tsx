"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";

const AVATARS = [
  "/images/user/user-01.jpg",
  "/images/user/user-02.jpg",
  "/images/user/user-03.jpg",
  "/images/user/user-04.jpg",
  "/images/user/user-05.jpg",
  "/images/user/user-06.jpg",
  "/images/user/user-07.jpg",
  "/images/user/user-08.jpg",
  "/images/user/user-09.jpg",
  "/images/user/user-10.jpg",
  "/images/user/user-11.jpg",
  "/images/user/user-12.jpg",
  "/images/user/user-13.jpg",
  "/images/user/user-14.jpg",
  "/images/user/user-15.jpg",
  "/images/user/user-16.jpg",
];

export default function FinalCtaSection() {
  return (
    <section className="relative overflow-hidden bg-[#0D1218] text-white py-24 sm:py-32">
      
      {/* Background Subtle Mosaic Grid of Student Faces */}
      <div className="absolute inset-0 grid grid-cols-4 sm:grid-cols-8 gap-2 p-2 opacity-[0.07] pointer-events-none select-none">
        {AVATARS.concat(AVATARS).map((src, idx) => (
          <div key={idx} className="relative aspect-square rounded-xl overflow-hidden grayscale">
            <Image
              src={src}
              alt="Alumni"
              fill
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {/* Radial vignette gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D1218] via-[#0D1218]/85 to-[#0D1218] pointer-events-none" />

      {/* Ambient Rose Glow */}
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full pointer-events-none blur-[120px] opacity-25"
        style={{ background: "radial-gradient(circle, #BF6A7D 0%, rgba(191,106,125,0) 70%)" }}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center space-y-6">
        
        {/* Floating Rose Badge with Arabic Calligraphy Letter "ع" */}
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#9C2444] text-white shadow-xl shadow-[#9C2444]/30 text-2xl font-bold font-serif mx-auto">
          ع
        </div>

        {/* Heading */}
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-tight">
          Get started learning the Arabic language <span className="font-serif italic font-normal text-[#E28292]">today</span>
        </h2>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed font-normal">
          Join learners from around the world — meet a native teacher, find your level and get a personal plan. Your first lesson is free.
        </p>

        {/* Action Buttons */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <div className="flex flex-col items-center">
            <Link
              href="/appointment-plus?service=free-lesson"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-sm font-semibold text-white bg-[#9C2444] hover:bg-[#831e39] rounded-xl shadow-xl shadow-[#9C2444]/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Book a free lesson
            </Link>
            <span className="text-[11px] text-gray-400 mt-2">
              30 min with a native teacher · free
            </span>
          </div>

          <Link
            href="/contact-us"
            className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-sm font-semibold text-white bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl transition-all self-start sm:self-auto"
          >
            Contact us
          </Link>
        </div>

        {/* Footnote */}
        <div className="pt-2">
          <span className="inline-block px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-gray-400">
            Limited free-lesson slots this week · One per email
          </span>
        </div>

      </div>
    </section>
  );
}
