"use client";

import { Link } from "@/i18n/navigation";

interface CourseItem {
  title: string;
  tag?: string;
  level?: string;
  desc: string;
  link?: string;
}

interface CoursesSectionProps {
  content?: {
    title?: string;
    subtitle?: string;
    courses?: CourseItem[];
  };
}

export default function CoursesSection({ content }: CoursesSectionProps) {
  const title = content?.title || "Comprehensive Arabic Courses for Every Goal";
  const subtitle =
    content?.subtitle ||
    "Choose from accredited Modern Standard, Egyptian dialect, youth, or Quranic tracks tailored to your pace.";

  const defaultCourses: CourseItem[] = [
    {
      title: "Modern Standard Arabic (MSA)",
      tag: "Most Popular",
      level: "Beginner to Advanced (Levels 1-8)",
      desc: "The universal formal language of Arab literature, journalism, diplomacy, and academia across the Middle East and North Africa.",
      link: "/courses/modern-standard-arabic",
    },
    {
      title: "Egyptian Colloquial Arabic (ECA)",
      tag: "Spoken Dialect",
      level: "Everyday Fluency (Levels 1-6)",
      desc: "Master the most widely understood spoken Arabic dialect. Ideal for daily life, travel, expats, and cinema across the Arab world.",
      link: "/courses/egyptian-colloquial",
    },
    {
      title: "Arabic for Kids & Teens",
      tag: "Ages 5 - 16",
      level: "Fun & Interactive",
      desc: "Playful, interactive sessions with illustrated stories, educational games, and child-specialist native teachers.",
      link: "/courses/kids-teens",
    },
    {
      title: "Islamic & Quranic Arabic",
      tag: "Classical Focus",
      level: "Tafseer, Tajweed & Grammar",
      desc: "Understand classical vocabulary, syntax, and rhetoric of the Holy Quran and traditional Islamic texts with certified scholars.",
      link: "/courses/quranic-arabic",
    },
  ];

  const courses = content?.courses && content.courses.length > 0 ? content.courses : defaultCourses;

  return (
    <section className="py-16 md:py-24 bg-gray-50/80 border-y border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-bold tracking-widest text-brand-600 uppercase mb-2 inline-block">
            ACCREDITED CURRICULUM
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            {title}
          </h2>
          <p className="mt-4 text-base sm:text-lg text-gray-600">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {courses.map((course, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-6 shadow-xs hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col justify-between group hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-block px-2.5 py-1 text-[11px] font-bold rounded-full bg-brand-50 text-brand-700">
                    {course.tag || "Course"}
                  </span>
                  <span className="text-xs font-medium text-gray-400">
                    {course.level || "Online"}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-gray-900 mb-2.5 group-hover:text-brand-500 transition-colors">
                  {course.title}
                </h3>

                <p className="text-sm text-gray-600 leading-relaxed mb-6">
                  {course.desc}
                </p>
              </div>

              <div>
                <Link
                  href={course.link || "/courses"}
                  className="inline-flex items-center text-sm font-bold text-brand-600 group-hover:text-brand-700 gap-1.5"
                >
                  View Details
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
