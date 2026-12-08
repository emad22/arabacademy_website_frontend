"use client";

interface Testimonial {
  name: string;
  role: string;
  text: string;
  rating?: number;
  stars?: number;
}

interface TestimonialsSectionProps {
  content?: {
    title?: string;
    subtitle?: string;
    testimonials?: Testimonial[];
    items?: Testimonial[];
  };
}

export default function TestimonialsSection({ content }: TestimonialsSectionProps) {
  const title = content?.title || "Trusted by Students, Diplomats & Universities Worldwide";
  const subtitle = content?.subtitle;

  const defaultTestimonials: Testimonial[] = [
    {
      name: "Sarah Jenkins",
      role: "Middle East Policy Analyst, Washington D.C.",
      text: "Arab Academy helped me go from zero to reading Arabic newspapers and having professional conversations in just 9 months!",
      rating: 5,
    },
    {
      name: "Omar Farooq",
      role: "Parent of 2 students, London",
      text: "My kids look forward to every lesson. The teachers are incredibly patient, kind, and use interactive methods that keep them hooked.",
      rating: 5,
    },
    {
      name: "David Miller",
      role: "Expat living in Cairo",
      text: "The Egyptian Colloquial course transformed my daily life in Egypt. I can now negotiate, chat with taxi drivers, and make local friends effortlessly.",
      rating: 5,
    },
  ];

  const raw = content?.testimonials || content?.items;
  const list = Array.isArray(raw) && raw.length > 0 ? raw : defaultTestimonials;

  return (
    <section className="py-16 md:py-24 bg-gray-50/70 border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-bold tracking-widest text-brand-600 uppercase mb-2 inline-block">
            STUDENT VOICES
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-4 text-base sm:text-lg text-gray-600">
              {subtitle}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {list.map((item, idx) => {
            const starCount = item.rating || item.stars || 5;
            return (
              <div key={idx} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex text-amber-400 mb-4">
                    {"★".repeat(Math.max(1, Math.min(5, starCount)))}
                  </div>
                  <p className="text-gray-700 italic text-base leading-relaxed mb-6">
                    &ldquo;{item.text}&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t border-gray-50">
                  <div className="font-bold text-gray-900">{item.name}</div>
                  <div className="text-xs text-gray-500">{item.role}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
