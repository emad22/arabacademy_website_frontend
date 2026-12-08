"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";

const STEPS = [
  {
    num: "1",
    title: "Choose a package",
    desc: "Essential, Fundamental or Comprehensive based on your certification needs.",
  },
  {
    num: "2",
    title: "Upload your ID & pick a slot",
    desc: "Choose an exam time that suits your timezone with verified proctoring.",
  },
  {
    num: "3",
    title: "Take the test online",
    desc: "Practice test and complete instructions arrive by email before test day.",
  },
  {
    num: "4",
    title: "Get your result",
    desc: "Access your score in My Account with a tamper-proof, verifiable digital certificate.",
  },
];

export default function AlptCertifySection() {
  return (
    <section className="py-20 bg-white text-gray-900 border-b border-gray-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Test Overview & 4 Steps */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-100 text-[11px] font-bold text-[#9C2444] uppercase tracking-wider">
              ALPT · ARABIC LANGUAGE PROFICIENCY TEST
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950">
              Certify your Arabic from <span className="font-serif italic font-normal text-[#9C2444]">anywhere</span>
            </h2>

            <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-xl">
              Take the Arabic Language Proficiency Test (ALPT) online. It measures listening, reading, writing and speaking — book online and take it safely from home.
            </p>

            {/* 4 Steps List */}
            <div className="space-y-4 pt-2">
              {STEPS.map((s) => (
                <div key={s.num} className="flex items-start gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {s.num}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{s.title}</h4>
                    <p className="text-xs text-gray-600 mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="pt-4 flex flex-wrap items-center gap-4">
              <Link
                href="/alpt"
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white bg-[#9C2444] hover:bg-[#831e39] rounded-lg shadow-md transition-all hover:scale-[1.02]"
              >
                Book your test →
              </Link>
              <Link
                href="/alpt"
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-all"
              >
                What is the ALPT? →
              </Link>
            </div>
          </div>

          {/* Right Column: Visual Exam & Certificate Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md rounded-2xl overflow-hidden border border-gray-200/80 shadow-xl bg-gray-900 text-white">
              
              {/* Image of student taking online test */}
              <div className="relative aspect-[4/3] w-full bg-gray-800">
                <Image
                  src="/images/cards/card-02.jpg"
                  alt="Student taking ALPT exam"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-black/20" />
                
                {/* Live Proctoring Badge */}
                <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-[11px] font-semibold text-white border border-white/20">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  Realtime proctored exam
                </div>
              </div>

              {/* Verified Certificate Floating Card */}
              <div className="p-6 bg-gray-950 border-t border-gray-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] tracking-wider uppercase text-gray-400 font-bold">ALPT CERTIFICATE</div>
                    <div className="text-base font-bold text-white mt-0.5">Level B2 · Verified</div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs text-gray-300">
                  <span>Score: 88/100 (Advanced High)</span>
                  <span className="text-emerald-400 font-semibold">Valid Worldwide</span>
                </div>

                <div className="text-center">
                  <span className="text-xs text-gray-400">
                    Official digital credential stored in your account
                  </span>
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
