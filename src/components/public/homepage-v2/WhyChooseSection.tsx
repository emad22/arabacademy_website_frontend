"use client";

import Image from "next/image";

export default function WhyChooseSection() {
  return (
    <section className="py-20 bg-white text-gray-900 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950">
            Why learners <span className="font-serif italic font-normal text-[#9C2444]">choose</span> Arab Academy
          </h2>
          <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
            The trusted way to study the Arabic language online — native teachers, a real curriculum and progress you can prove.
          </p>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Bento Card 1: Large Feature with Live Teacher Photo */}
          <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-gray-200/80 shadow-md bg-gray-900 text-white min-h-[380px] sm:min-h-[420px] flex flex-col justify-end p-6 sm:p-10 group">
            <Image
              src="/images/cards/card-01.jpg"
              alt="Live 1-on-1 with native teachers"
              fill
              className="object-cover object-center brightness-75 group-hover:scale-105 transition-transform duration-500"
            />
            {/* Gradient Overlay for high text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10" />

            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-rose-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live 1-on-1 with native teachers
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold leading-snug">
                Every class is live with a qualified native speaker.
              </h3>
              <p className="text-sm sm:text-base text-gray-300 max-w-xl leading-relaxed">
                Choose a male or female teacher and a time that suits you. Learn speaking, grammar, and pronunciation with personal real-time coaching.
              </p>
            </div>
          </div>

          {/* Bento Column: 2 Stacked Sleek Cards */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Card 2: Real Curriculum */}
            <div className="flex-1 rounded-3xl p-6 sm:p-8 bg-[#161D26] text-white border border-white/10 shadow-md relative overflow-hidden flex flex-col justify-between group hover:border-[#BF6A7D]/40 transition-colors">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#BF6A7D]/20 border border-[#BF6A7D]/30 flex items-center justify-center text-rose-300">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">
                  A real curriculum, MSA 100 to 602
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  Structured levels with interactive activities, writing assignments and automated tests — not random disconnected lessons.
                </p>
              </div>

              <div className="pt-4 flex items-center gap-2 text-xs text-rose-300 font-semibold">
                <span>Standardized CEFR Alignment</span>
                <span>→</span>
              </div>
            </div>

            {/* Card 3: Certificates */}
            <div className="flex-1 rounded-3xl p-6 sm:p-8 bg-[#161D26] text-white border border-white/10 shadow-md relative overflow-hidden flex flex-col justify-between group hover:border-emerald-500/40 transition-colors">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">
                  Certificates you can prove
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  Earn a verified certificate for every level you finish, then officially certify your Arabic proficiency globally with the ALPT.
                </p>
              </div>

              <div className="pt-4 flex items-center gap-2 text-xs text-emerald-300 font-semibold">
                <span>Internationally Recognized</span>
                <span>→</span>
              </div>
            </div>

          </div>

        </div>

        {/* Stats Strip Below (from Figma) */}
        <div className="mt-14 rounded-2xl bg-gray-50 border border-gray-200/80 p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-gray-200">
            <div className="pt-4 md:pt-0">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#9C2444]">100+</div>
              <div className="text-xs sm:text-sm text-gray-600 font-medium mt-1">institutions trust Arab Academy</div>
            </div>
            <div className="pt-4 md:pt-0 md:px-4">
              <div className="text-3xl sm:text-4xl font-extrabold text-gray-900">24/7</div>
              <div className="text-xs sm:text-sm text-gray-600 font-medium mt-1">live classes in any timezone</div>
            </div>
            <div className="pt-4 md:pt-0 md:pl-4">
              <div className="text-3xl sm:text-4xl font-extrabold text-gray-900">A1 → C1</div>
              <div className="text-xs sm:text-sm text-gray-600 font-medium mt-1">beginner to advanced levels</div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
