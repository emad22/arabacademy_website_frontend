"use client";

const INSTITUTIONS = [
  "Cambridge University",
  "Manchester",
  "INSEAD",
  "Howard University",
  "Georgia Tech",
  "US Air Force Academy",
  "Durham University",
  "Cal U",
  "Georgetown University",
  "Columbia University",
];

export default function PartnerStrip() {
  return (
    <section className="bg-[#0E1319] py-8 border-b border-white/5 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 text-center mb-5">
        <p className="text-[11px] font-semibold tracking-widest uppercase text-gray-400">
          Trusted by 100+ universities, schools and institutions
        </p>
      </div>

      {/* Infinite Marquee Strip */}
      <div className="relative w-full overflow-hidden flex items-center">
        {/* Left & Right gradient fades for smooth fade-in/out */}
        <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#0E1319] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#0E1319] to-transparent z-10 pointer-events-none" />

        <div className="flex shrink-0 animate-marquee items-center gap-10 sm:gap-14 text-gray-400/80 font-medium text-sm sm:text-base">
          {INSTITUTIONS.concat(INSTITUTIONS).map((inst, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 whitespace-nowrap hover:text-white transition-colors cursor-default"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400/40" />
              <span>{inst}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
