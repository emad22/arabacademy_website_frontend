import type { Metadata } from "next";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import FreeLessonBookingWidget from "@/components/public/FreeLessonBookingWidget";

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ service?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";

  return {
    title: isAr
      ? "احجز درسك المجاني المباشر | أكاديمية الفصحى Arab Academy"
      : "Book Your Free Live Arabic Lesson | Arab Academy",
    description: isAr
      ? "جرب دراسة اللغة العربية مجاناً لمدة 50 دقيقة مباشرة مع نخبة من مدرسينا المعتمدين من القاهرة. لا يشترط وجود بطاقة ائتمان."
      : "Experience a 1-on-1 private Arabic lesson for 50 minutes live with certified native instructors from Cairo. No credit card required.",
    openGraph: {
      title: isAr
        ? "احجز درسك المجاني المباشر | أكاديمية الفصحى"
        : "Book Your Free Live Arabic Lesson | Arab Academy",
      description: isAr
        ? "درس تجريبي فردي مجاني لتحديد مستواك وبدء رحلة إتقان الفصحى أو اللهجة المصرية."
        : "Free 1-on-1 trial Arabic lesson with our expert native educators.",
      type: "website",
    },
  };
}

export default async function FreeLessonPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const { service } = await searchParams;
  const isAr = locale === "ar";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />

      <main className="flex-1 py-10 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto mb-8 text-center">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight mb-3">
            {isAr ? "ابدأ رحلتك التعليمية بدرس مجاني" : "Experience Arabic Learning for Free"}
          </h1>
          <p className="text-gray-600 text-base sm:text-lg max-w-2xl mx-auto">
            {isAr
              ? "اختر الدرس والمدرس المناسب واحجز موعدك المباشر في أقل من دقيقة واحدة عبر نظام الحجز الذكي."
              : "Select your lesson and preferred teacher, then secure your slot in under a minute with instant live scheduling."}
          </p>
        </div>

        <FreeLessonBookingWidget initialServiceId={service} />

        {/* Value Props Grid */}
        <div className="max-w-4xl mx-auto mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          <div className="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="text-3xl mb-2">🎯</div>
            <h3 className="font-bold text-gray-900 text-sm mb-1">{isAr ? "تحديد مستوى دقيق" : "Accurate Level Placement"}</h3>
            <p className="text-xs text-gray-500">
              {isAr
                ? "تقييم كامل لمهاراتك في المحادثة والقراءة والاستماع من أول جلسة."
                : "Evaluate your conversational, grammar, and reading skills in real time."}
            </p>
          </div>
          <div className="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="text-3xl mb-2">👨‍🏫</div>
            <h3 className="font-bold text-gray-900 text-sm mb-1">{isAr ? "معلمون معتمدون فقط" : "Certified Native Tutors"}</h3>
            <p className="text-xs text-gray-500">
              {isAr
                ? "أساتذة متخصصون في تعليم الفصحى واللهجات للناطقين بغيرها بخبرة تزيد عن 25 عاماً."
                : "Passionate Cairo university graduates with 25+ years institutional heritage."}
            </p>
          </div>
          <div className="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="text-3xl mb-2">🛡️</div>
            <h3 className="font-bold text-gray-900 text-sm mb-1">{isAr ? "بدون أي التزام مالي" : "No Commitment Required"}</h3>
            <p className="text-xs text-gray-500">
              {isAr
                ? "لا نطلب بطاقة ائتمانية. جرب الدرس مجاناً وقرر بعدها ما يناسبك."
                : "Zero payment details required. Enjoy your trial lesson with total peace of mind."}
            </p>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
