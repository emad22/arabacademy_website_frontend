"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";

const ARTICLES = [
  {
    id: 1,
    tag: "Learning Arabic",
    readTime: "6 min read",
    title: "Make Arabic Listening Practice Part of Your Day",
    desc: "Discover effortless techniques to immerse yourself in everyday Arabic conversations, podcasts, and news.",
    image: "/images/cards/card-01.jpg",
    slug: "/blog",
  },
  {
    id: 2,
    tag: "Learning Arabic Online",
    readTime: "5 min read",
    title: "Arab Academy: Your Way to Study Arabic Language Online",
    desc: "How 1-on-1 tutoring combined with structured curricula outperforms automated language apps.",
    image: "/images/cards/card-02.jpg",
    slug: "/blog",
  },
  {
    id: 3,
    tag: "Beginners",
    readTime: "7 min read",
    title: "Learn Arabic Basics for Beginners: Build a Strong Foundation",
    desc: "Mastering the letters, sounds, and greetings you need to speak your first Arabic sentences with confidence.",
    image: "/images/cards/card-03.jpg",
    slug: "/blog",
  },
];

export default function BlogResourcesSection() {
  return (
    <section className="py-20 bg-white text-gray-900 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header with Visit the blog button */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950">
              Helpful resources from our <span className="font-serif italic font-normal text-[#9C2444]">blog</span>
            </h2>
            <p className="text-base text-gray-600">
              Arabic listening practice, beginner basics and study tips from our teachers.
            </p>
          </div>

          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#9C2444] transition-colors self-start md:self-auto shrink-0"
          >
            <span>Visit the blog</span>
            <span>→</span>
          </Link>
        </div>

        {/* 3 Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {ARTICLES.map((article) => (
            <article
              key={article.id}
              className="group flex flex-col justify-between rounded-2xl overflow-hidden border border-gray-200/80 bg-white hover:shadow-lg transition-all"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                  <Image
                    src={article.image}
                    alt={article.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-6 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                    <span className="text-[#9C2444]">{article.tag}</span>
                    <span>·</span>
                    <span>{article.readTime}</span>
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#9C2444] transition-colors line-clamp-2">
                    <Link href={article.slug}>
                      {article.title}
                    </Link>
                  </h3>

                  <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                    {article.desc}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-2">
                <Link
                  href={article.slug}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C2444] group-hover:underline"
                >
                  <span>Read article</span>
                  <span>→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
}
