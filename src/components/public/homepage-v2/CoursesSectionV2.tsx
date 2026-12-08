"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import Image from "next/image";

interface CourseCard {
  id: string;
  tag: string;
  title: string;
  price: string;
  instructor: string;
  lessons: string;
  duration: string;
  image: string;
  link: string;
}

const COURSES_BY_TAB: Record<string, CourseCard[]> = {
  MSA: [
    {
      id: "msa-100",
      tag: "Modern Standard Arabic",
      title: "MSA 100 · The Alphabet",
      price: "$69/mo",
      instructor: "with Ustaza Mona Adel",
      lessons: "24 lessons",
      duration: "6 weeks",
      image: "/images/cards/card-01.jpg",
      link: "/courses/modern-standard-arabic",
    },
    {
      id: "msa-101",
      tag: "Modern Standard Arabic",
      title: "MSA 101 · Foundations",
      price: "$69/mo",
      instructor: "with Ustaz Karim Fathy",
      lessons: "30 lessons",
      duration: "8 weeks",
      image: "/images/cards/card-02.jpg",
      link: "/courses/modern-standard-arabic",
    },
    {
      id: "msa-201",
      tag: "Modern Standard Arabic",
      title: "MSA 201 · Society",
      price: "$69/mo",
      instructor: "with Ustaza Salma Hany",
      lessons: "36 lessons",
      duration: "10 weeks",
      image: "/images/cards/card-03.jpg",
      link: "/courses/modern-standard-arabic",
    },
  ],
  "Egyptian Arabic": [
    {
      id: "eca-101",
      tag: "Egyptian Dialect",
      title: "ECA 101 · Everyday Cairo",
      price: "$69/mo",
      instructor: "with Ustaz Ahmed Tarek",
      lessons: "24 lessons",
      duration: "6 weeks",
      image: "/images/cards/card-01.jpg",
      link: "/courses/egyptian-colloquial",
    },
    {
      id: "eca-201",
      tag: "Egyptian Dialect",
      title: "ECA 201 · Fluency & Culture",
      price: "$69/mo",
      instructor: "with Ustaza Nouran El-Sayed",
      lessons: "32 lessons",
      duration: "8 weeks",
      image: "/images/cards/card-02.jpg",
      link: "/courses/egyptian-colloquial",
    },
    {
      id: "eca-301",
      tag: "Egyptian Dialect",
      title: "ECA 301 · Media & Expressions",
      price: "$79/mo",
      instructor: "with Ustaz Mahmoud Hassan",
      lessons: "36 lessons",
      duration: "10 weeks",
      image: "/images/cards/card-03.jpg",
      link: "/courses/egyptian-colloquial",
    },
  ],
  Teens: [
    {
      id: "teens-100",
      tag: "Arabic for Teens",
      title: "Teens 100 · High School Arabic",
      price: "$69/mo",
      instructor: "with Ustaza Dina Ragab",
      lessons: "20 lessons",
      duration: "5 weeks",
      image: "/images/cards/card-01.jpg",
      link: "/courses/kids-teens",
    },
    {
      id: "teens-ib",
      tag: "Arabic for Teens",
      title: "GCSE & IB Arabic Prep",
      price: "$89/mo",
      instructor: "with Ustaz Karim Fathy",
      lessons: "30 lessons",
      duration: "8 weeks",
      image: "/images/cards/card-02.jpg",
      link: "/courses/kids-teens",
    },
    {
      id: "teens-speaking",
      tag: "Arabic for Teens",
      title: "Teens Conversation Club",
      price: "$59/mo",
      instructor: "with Ustaza Salma Hany",
      lessons: "16 lessons",
      duration: "4 weeks",
      image: "/images/cards/card-03.jpg",
      link: "/courses/kids-teens",
    },
  ],
  Kids: [
    {
      id: "kids-alphabets",
      tag: "Arabic for Kids",
      title: "Little Explorers: Arabic Alphabet",
      price: "$59/mo",
      instructor: "with Ustaza Reem Mostafa",
      lessons: "16 lessons",
      duration: "4 weeks",
      image: "/images/cards/card-01.jpg",
      link: "/courses/kids-teens",
    },
    {
      id: "kids-stories",
      tag: "Arabic for Kids",
      title: "Fun Stories & Vocabulary",
      price: "$69/mo",
      instructor: "with Ustaza Mona Adel",
      lessons: "24 lessons",
      duration: "6 weeks",
      image: "/images/cards/card-02.jpg",
      link: "/courses/kids-teens",
    },
    {
      id: "kids-quran",
      tag: "Quran for Kids",
      title: "Junior Quran & Tajweed",
      price: "$69/mo",
      instructor: "with Sheikh Mohamed Adel",
      lessons: "24 lessons",
      duration: "6 weeks",
      image: "/images/cards/card-03.jpg",
      link: "/courses/quranic-arabic",
    },
  ],
};

const TABS = ["MSA", "Egyptian Arabic", "Teens", "Kids"];

export default function CoursesSectionV2() {
  const [activeTab, setActiveTab] = useState("MSA");
  const currentCourses = COURSES_BY_TAB[activeTab] || COURSES_BY_TAB.MSA;

  return (
    <section className="py-20 bg-[#F9FAFB] text-gray-900 border-b border-gray-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950">
            Online Arabic <span className="font-serif italic font-normal text-[#9C2444]">courses</span> for every goal
          </h2>
          <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
            Arabic for teens & adults and Arabic for kids — structured from beginner to advanced and taught live by native teachers. Pick a program to see popular courses.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center justify-center gap-2 mb-12 flex-wrap">
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-[#9C2444] text-white shadow-md shadow-[#9C2444]/20"
                    : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Course Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {currentCourses.map((course) => (
            <div
              key={course.id}
              className="group bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col"
            >
              {/* Course Thumbnail */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                <Image
                  src={course.image}
                  alt={course.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs px-3 py-1 rounded-full text-[11px] font-semibold text-gray-800 shadow-xs">
                  {course.tag}
                </div>
              </div>

              {/* Course Content */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#9C2444] transition-colors">
                      {course.title}
                    </h3>
                    <span className="text-sm font-bold text-[#9C2444] shrink-0">
                      {course.price}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 font-medium">
                    {course.instructor}
                  </p>
                </div>

                {/* Metadata Pills */}
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100 text-xs text-gray-600">
                  <div className="bg-gray-50 p-2.5 rounded-lg">
                    <span className="text-[10px] text-gray-400 block uppercase font-medium">Lessons</span>
                    <span className="font-semibold text-gray-800">{course.lessons}</span>
                  </div>
                  <div className="bg-gray-50 p-2.5 rounded-lg">
                    <span className="text-[10px] text-gray-400 block uppercase font-medium">Duration</span>
                    <span className="font-semibold text-gray-800">{course.duration}</span>
                  </div>
                </div>

                {/* View Course Button */}
                <Link
                  href={course.link}
                  className="block w-full py-2.5 px-4 text-center text-xs font-semibold uppercase tracking-wider rounded-lg border border-gray-300 text-gray-700 hover:bg-[#9C2444] hover:text-white hover:border-[#9C2444] transition-all"
                >
                  View course
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Link */}
        <div className="text-center mt-12">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 hover:text-[#9C2444] transition-colors group"
          >
            <span>Browse all courses</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
        </div>

      </div>
    </section>
  );
}
