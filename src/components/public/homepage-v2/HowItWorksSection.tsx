"use client";

import { Link } from "@/i18n/navigation";

const GOALS = [
  { text: "Chat in everyday life", target: "Egyptian Arabic", link: "/courses/egyptian-colloquial" },
  { text: "Read the Quran", target: "MSA", link: "/courses/quranic-arabic" },
  { text: "Arabic for work", target: "MSA", link: "/courses/modern-standard-arabic" },
  { text: "Prove my level", target: "ALPT", link: "/alpt" },
  { text: "Teach my child", target: "Kids", link: "/courses/kids-teens" },
  { text: "Pass GCSE / IB", target: "Teens", link: "/courses/kids-teens" },
];

export default function HowItWorksSection() {
  return (
    <section className="py-20 bg-[#FBFBFC] text-gray-900 border-b border-gray-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950">
            Discover, Book & <span className="font-serif italic font-normal text-[#9C2444]">Learn</span>
          </h2>
          <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
            How it works: three simple steps to start learning Arabic online — from your free lesson to your first live class.
          </p>
        </div>

        {/* 3 Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          
          {/* Step 1 */}
          <div className="bg-white rounded-2xl p-8 border border-gray-200/80 shadow-xs relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#9C2444]">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-950">
                1. Find your path
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Pick a program — Modern Standard Arabic, Egyptian Arabic, Teens or Kids — or tell us your goal and our advisors will recommend one.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-white rounded-2xl p-8 border border-gray-200/80 shadow-xs relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-950">
                2. Book a free lesson
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Meet a certified native teacher for 30 minutes online. They will evaluate your level, understand your objectives, and customize your study plan.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-white rounded-2xl p-8 border border-gray-200/80 shadow-xs relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-950">
                3. Start learning live
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Join 1-on-1 classes 24/7 at your preferred schedule, track your progress in your student dashboard, and earn accredited certificates.
              </p>
            </div>
          </div>

        </div>

        {/* Goal Badges Area (from Figma) */}
        <div className="mt-14 pt-10 border-t border-gray-200/80 text-center space-y-4">
          <p className="text-xs uppercase tracking-wider font-semibold text-gray-500">
            Not sure which course? Start with your goal
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 max-w-4xl mx-auto">
            {GOALS.map((g, idx) => (
              <Link
                key={idx}
                href={g.link}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-rose-50 border border-gray-200 hover:border-rose-200 text-xs text-gray-700 hover:text-[#9C2444] transition-all shadow-2xs group"
              >
                <span>{g.text}</span>
                <span className="text-[#9C2444] font-semibold group-hover:translate-x-0.5 transition-transform">
                  → {g.target}
                </span>
              </Link>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
