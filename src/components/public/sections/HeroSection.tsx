"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { SmartButton } from "@/components/public/SmartButton";

export interface HeroSectionProps {
  content?: {
    headline?: string;
    subheadline?: string;
    primary_btn_text?: string;
    primary_btn_url?: string;
    secondary_btn_text?: string;
    secondary_btn_url?: string;
    hero_badge?: string;
    badge_text?: string;
    image?: string;
    hero_card_badge?: string;
    hero_card_title?: string;
    hero_card_subtitle?: string;
    hero_card_stat1_val?: string;
    hero_card_stat1_label?: string;
    hero_card_stat2_val?: string;
    hero_card_stat2_label?: string;
    hero_card_btn_text?: string;
    hero_card_btn_url?: string;
    trust_rating?: string;
    trust_alumni?: string;
    trust_instructors?: string;
  };
}

export default function HeroSection({ content }: HeroSectionProps) {
  const badge = content?.hero_badge || content?.badge_text;
  const headline =
    content?.headline || "Start Your Journey to Fluency with Arab Academy";
  const subheadline =
    content?.subheadline ||
    "Our Online Arabic courses for kids, teens, and adults are available 24/7 for all levels (beginner to advanced).";
  const primaryText = content?.primary_btn_text || "START LEARNING TODAY";
  const primaryUrl = content?.primary_btn_url || "/courses";
  const secondaryText = content?.secondary_btn_text || "FREE LESSON";
  const secondaryUrl = content?.secondary_btn_url || "/courses";

  // Card details
  const cardBadge = content?.hero_card_badge || "Live 1-on-1 Sessions Online";
  const cardTitle = content?.hero_card_title || "Learn Arabic from Cairo's finest educators";
  const cardSubtitle =
    content?.hero_card_subtitle ||
    "Personalized curriculum with flexible scheduling. Speak from your very first lesson with certified native speakers.";
  const stat1Val = content?.hero_card_stat1_val || "100%";
  const stat1Label = content?.hero_card_stat1_label || "Certified Tutors";
  const stat2Val = content?.hero_card_stat2_val || "ALPT";
  const stat2Label = content?.hero_card_stat2_label || "Official Exam Prep";
  const cardBtnText = content?.hero_card_btn_text || "Explore Programs";
  const cardBtnUrl = content?.hero_card_btn_url || "/courses";

  // Trust highlights
  const trustRating = content?.trust_rating || "4.9/5 Rating";
  const trustAlumni = content?.trust_alumni || "150,000+ Alumni in 90+ Countries";
  const trustInstructors = content?.trust_instructors || "24/7 Live Native Instructors";

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-gray-50/70 via-white to-white py-12 md:py-20 lg:py-24">
      {/* Background subtle decorative elements */}
      <div className="absolute top-0 right-0 -z-10 translate-x-1/3 -translate-y-1/4 transform opacity-10 pointer-events-none">
        <svg width="600" height="600" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="80" stroke="#9C2444" strokeWidth="20" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Authentic Hero Content */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            <div className="space-y-4">
              {badge && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200/80 text-xs font-bold text-brand-700 tracking-wider uppercase mb-1">
                  <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></span>
                  {badge}
                </div>
              )}
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-gray-900 tracking-tight leading-[1.15]">
                {headline}
              </h1>
              <p className="text-lg sm:text-xl text-gray-700 max-w-2xl leading-relaxed">
                {subheadline}
              </p>
            </div>

            {/* Action Buttons styled precisely as Arab Academy */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <SmartButton
                content={content}
                prefix="primary_btn"
                className="px-8 py-3.5 uppercase tracking-wider text-white bg-brand-500 hover:bg-brand-600 rounded shadow-md hover:shadow-lg"
                defaultText="START LEARNING ARABIC"
                defaultUrl="/courses"
              />
              <SmartButton
                content={content}
                prefix="secondary_btn"
                className="px-8 py-3.5 uppercase tracking-wider text-brand-500 hover:text-brand-600 border border-brand-500 hover:bg-brand-50 rounded"
                defaultText="TALK TO AN ADVISOR"
                defaultUrl="/contact"
              />
            </div>

            {/* Social Trust Highlights */}
            <div className="pt-6 border-t border-gray-100 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <span className="flex text-amber-400">★★★★★</span>
                <span className="font-semibold text-gray-700">{trustRating}</span>
              </div>
              <div className="h-3 w-px bg-gray-300"></div>
              <div>
                <span className="font-semibold text-gray-700">{trustAlumni}</span>
              </div>
              <div className="h-3 w-px bg-gray-300"></div>
              <div>
                <span className="font-semibold text-gray-700">{trustInstructors}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual or Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {content?.image ? (
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={content.image}
                    alt={headline}
                    className="w-full h-auto object-cover rounded-2xl"
                  />
                </div>
              ) : (
                /* Decorative Backdrop Card */
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gray-100 bg-gradient-to-tr from-brand-950 via-brand-900 to-brand-800 text-white p-8 sm:p-10">
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-rose-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      {cardBadge}
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-bold leading-snug">
                      {cardTitle}
                    </h3>

                    <p className="text-sm text-rose-100/80 leading-relaxed">
                      {cardSubtitle}
                    </p>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="p-3 rounded-xl bg-white/10 backdrop-blur-xs">
                        <div className="text-xl font-bold text-white">{stat1Val}</div>
                        <div className="text-xs text-rose-200">{stat1Label}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-white/10 backdrop-blur-xs">
                        <div className="text-xl font-bold text-white">{stat2Val}</div>
                        <div className="text-xs text-rose-200">{stat2Label}</div>
                      </div>
                    </div>

                    <SmartButton
                      content={content}
                      prefix="hero_card_btn"
                      className="w-full uppercase tracking-wider text-brand-900 bg-white hover:bg-rose-50 shadow-md"
                      defaultText="EXPLORE COURSES &amp; ENROLL"
                      defaultUrl="/courses"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
