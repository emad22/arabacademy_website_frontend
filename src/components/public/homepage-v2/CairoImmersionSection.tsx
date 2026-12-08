"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";

export default function CairoImmersionSection() {
  return (
    <section className="py-16 bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Dark Luxury Card with Cairo Background */}
        <div className="relative rounded-3xl overflow-hidden bg-[#121822] text-white p-8 sm:p-12 lg:p-16 border border-white/10 shadow-2xl">
          
          {/* Ambient Glow */}
          <div 
            className="absolute top-0 right-0 w-96 h-96 rounded-full pointer-events-none blur-[100px] opacity-20"
            style={{ background: "radial-gradient(circle, #BF6A7D 0%, rgba(191,106,125,0) 70%)" }}
          />

          <div className="relative z-10 max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-rose-200">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              LEARN ARABIC IN CAIRO
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
              Prefer to learn in person? Learn Arabic in <span className="font-serif italic font-normal text-[#E28292]">Cairo</span>
            </h2>

            <p className="text-base sm:text-lg text-gray-300 leading-relaxed font-normal">
              Put your Arabic into practice with an Egyptian cultural immersion experience — live classes with native teachers at our historic Garden City campus along the Nile.
            </p>

            <div className="pt-2">
              <Link
                href="/arabic-in-cairo"
                className="inline-flex items-center justify-center px-7 py-3.5 text-sm font-semibold text-white bg-[#9C2444] hover:bg-[#831e39] rounded-lg shadow-lg shadow-[#9C2444]/30 transition-all hover:scale-[1.02]"
              >
                Explore the Cairo program →
              </Link>
            </div>
          </div>

          {/* Decorative Nile / Cairo motif subtle graphic */}
          <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 pointer-events-none hidden lg:block">
            <svg viewBox="0 0 400 400" className="w-full h-full text-white" fill="currentColor">
              <circle cx="200" cy="200" r="180" stroke="currentColor" strokeWidth="2" fill="none" />
              <circle cx="200" cy="200" r="120" stroke="currentColor" strokeWidth="2" fill="none" />
              <circle cx="200" cy="200" r="60" stroke="currentColor" strokeWidth="2" fill="none" />
            </svg>
          </div>

        </div>

      </div>
    </section>
  );
}
