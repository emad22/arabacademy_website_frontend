"use client";

interface Feature {
  title: string;
  desc: string;
  icon?: string;
}

interface FeaturesSectionProps {
  content?: {
    title?: string;
    subtitle?: string;
    features?: Feature[];
    items?: Feature[];
  };
}

export default function FeaturesSection({ content }: FeaturesSectionProps) {
  const title = content?.title || "Why Over 150,000 Students Trust Arab Academy";
  const subtitle = content?.subtitle;

  const defaultFeatures: Feature[] = [
    {
      title: "24/7 Scheduling Flexibility",
      desc: "Reserve 1-on-1 private lessons at the times that fit your work, school, or family routine anywhere in the world.",
    },
    {
      title: "Certified Native Instructors",
      desc: "All teachers are university graduates specialized in teaching Arabic as a second language with years of coaching.",
    },
    {
      title: "ALPT Accredited Certifications",
      desc: "Receive internationally recognized credentials endorsed by global employers, universities, and diplomatic institutes.",
    },
    {
      title: "Immersion In Cairo Campus",
      desc: "Seamlessly transition between online study and in-person cultural immersion programs at our Garden City campus in Cairo.",
    },
  ];

  const raw = content?.features || content?.items;
  const features = Array.isArray(raw) && raw.length > 0 ? raw : defaultFeatures;

  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold tracking-widest text-brand-600 uppercase mb-2 inline-block">
            THE ARAB ACADEMY ADVANTAGE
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feat, idx) => (
            <div key={idx} className="relative p-6 rounded-2xl bg-gray-50/70 border border-gray-100/80 hover:bg-white hover:shadow-lg transition-all duration-200">
              <div className="w-12 h-12 rounded-xl bg-brand-500 text-white flex items-center justify-center font-bold text-lg mb-5 shadow-sm">
                {feat.icon || `0${idx + 1}`}
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">{feat.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
