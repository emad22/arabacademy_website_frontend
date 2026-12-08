"use client";

import { SmartButton } from "@/components/public/SmartButton";

interface CtaSectionProps {
  content?: any;
}

export default function CtaSection({ content }: CtaSectionProps) {
  const title = content?.title || "Start Your Arabic Learning Journey Today";
  const subtitle =
    content?.subtitle ||
    "Join over 150,000 satisfied learners from across the globe. Book your first trial session in minutes.";

  return (
    <section className="py-16 md:py-20 bg-brand-500 text-white relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
          {title}
        </h2>
        <p className="text-lg sm:text-xl text-rose-100 max-w-2xl mx-auto">
          {subtitle}
        </p>
        <div className="pt-4 flex flex-wrap justify-center gap-4">
          <SmartButton
            content={content}
            prefix="button"
            className="px-8 py-3.5 uppercase tracking-wider text-brand-900 bg-white hover:bg-rose-50 shadow-lg"
            defaultText="GET STARTED NOW"
            defaultUrl="/courses"
          />
          <SmartButton
            content={content}
            prefix="secondary_btn"
            className="px-8 py-3.5 uppercase tracking-wider text-white border-2 border-white/80 hover:bg-white/10"
            defaultText="TALK TO AN ADVISOR"
            defaultUrl="/contact"
          />
        </div>
      </div>
    </section>
  );
}
