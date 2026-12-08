"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";

const TESTIMONIALS = [
  {
    quote: "Arab Academy opened the door to speak Arabic comfortably with strangers and family.",
    handle: "@omar.ashmawi",
    avatar: "/images/user/user-01.jpg",
    country: "Egypt / UK",
  },
  {
    quote: "More confidence in Arabic and a real feel for cultural topics in Egypt.",
    handle: "@joanna.m",
    avatar: "/images/user/user-02.jpg",
    country: "USA",
  },
  {
    quote: "It opened my mind to a new culture and I've made a lot of new friends.",
    handle: "@amadou.t",
    avatar: "/images/user/user-03.jpg",
    country: "France",
  },
  {
    quote: "My teacher made grammar finally click. I read the news now!",
    handle: "@lena.k",
    avatar: "/images/user/user-04.jpg",
    country: "Germany",
  },
  {
    quote: "Flexible times worked perfectly with my job in Dubai.",
    handle: "@james.r",
    avatar: "/images/user/user-05.jpg",
    country: "UAE",
  },
  {
    quote: "My kids actually ask for their Arabic class now.",
    handle: "@sara.h",
    avatar: "/images/user/user-06.jpg",
    country: "Canada",
  },
  {
    quote: "Passed my ALPT and got the job I wanted in diplomacy.",
    handle: "@daniel.p",
    avatar: "/images/user/user-07.jpg",
    country: "Australia",
  },
  {
    quote: "Egyptian Arabic in 3 months — I can chat with my in-laws naturally.",
    handle: "@mei.l",
    avatar: "/images/user/user-08.jpg",
    country: "Singapore",
  },
  {
    quote: "Best structured MSA course I've tried after years of struggling with apps.",
    handle: "@ahmed.b",
    avatar: "/images/user/user-09.jpg",
    country: "UK",
  },
];

export default function TestimonialsSectionV2() {
  return (
    <section className="py-20 bg-[#FBFBFC] text-gray-900 border-b border-gray-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950">
            Hear from our <span className="font-serif italic font-normal text-[#9C2444]">learners</span>
          </h2>
          <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
            Real progress from students in 50+ countries — at work, in the family and on the ALPT.
          </p>
        </div>

        {/* Testimonials Masonry / Multi-column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
            >
              <p className="text-sm text-gray-800 leading-relaxed font-normal italic">
                &ldquo;{item.quote}&rdquo;
              </p>

              <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
                <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 ring-1 ring-gray-200">
                  <Image
                    src={item.avatar}
                    alt={item.handle}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="text-xs font-semibold text-gray-900">
                    {item.handle}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {item.country}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Link */}
        <div className="text-center mt-12">
          <Link
            href="/reviews"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 hover:text-[#9C2444] transition-colors group"
          >
            <span>Read all reviews</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
        </div>

      </div>
    </section>
  );
}
