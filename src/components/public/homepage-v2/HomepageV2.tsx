"use client";

import HeroSectionV2 from "./HeroSectionV2";
import PartnerStrip from "./PartnerStrip";
import CoursesSectionV2 from "./CoursesSectionV2";
import WhyChooseSection from "./WhyChooseSection";
import HowItWorksSection from "./HowItWorksSection";
import AlptCertifySection from "./AlptCertifySection";
import TestimonialsSectionV2 from "./TestimonialsSectionV2";
import CairoImmersionSection from "./CairoImmersionSection";
import BlogResourcesSection from "./BlogResourcesSection";
import FinalCtaSection from "./FinalCtaSection";

export default function HomepageV2() {
  return (
    <main className="w-full overflow-hidden bg-white">
      {/* 1. Hero Section V2 (Dark Luxury Theme with Word Rotator & Live Badges) */}
      <HeroSectionV2 />

      {/* 2. University / Partners Infinite Marquee */}
      <PartnerStrip />

      {/* 3. Online Courses by Goal (Tabs & Course Cards) */}
      <CoursesSectionV2 />

      {/* 4. Why Learners Choose Arab Academy (Bento Grid) */}
      <WhyChooseSection />

      {/* 5. Discover, Book & Learn (3 Steps + Goal Chips) */}
      <HowItWorksSection />

      {/* 6. ALPT Certification from Anywhere */}
      <AlptCertifySection />

      {/* 7. Hear from our Learners (Student Reviews) */}
      <TestimonialsSectionV2 />

      {/* 8. Learn Arabic in Cairo Immersion Card */}
      <CairoImmersionSection />

      {/* 9. Helpful Resources from our Blog */}
      <BlogResourcesSection />

      {/* 10. Final Call to Action */}
      <FinalCtaSection />
    </main>
  );
}
