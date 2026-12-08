"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams } from "next/navigation";
import {
  publicBookingApi,
  BookingServiceItem,
  TeacherCard,
  AvailabilityResponse,
  SlotItem,
  BookingResult,
} from "@/lib/publicBookingApi";

interface Props {
  initialServiceId?: number | string;
  className?: string;
  content?: Record<string, any>;
}

export default function FreeLessonBookingWidget({ initialServiceId, className = "" }: Props) {
  const params = useParams();
  const locale = (params?.locale as string) || "en";
  const isAr = locale === "ar";

  // Form State
  const [step, setStep] = useState<number>(1);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Data
  const [services, setServices] = useState<BookingServiceItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherCard[]>([]);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);

  // Selections
  const [selectedService, setSelectedService] = useState<BookingServiceItem | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherCard | null | "any">("any");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);

  // Student Form
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  // Result
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null);

  // Timezone detection
  const userTimezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      return "UTC";
    }
  }, []);

  // 1. Load Services & Teachers on mount
  useEffect(() => {
    async function init() {
      try {
        setLoadingServices(true);
        const [servicesData, teachersData] = await Promise.all([
          publicBookingApi.getServices(),
          publicBookingApi.getTeachers(),
        ]);

        setServices(servicesData);
        setTeachers(teachersData);

        // Pre-select service
        if (initialServiceId) {
          const match = servicesData.find(
            (s) => String(s.id) === String(initialServiceId) || String(s.appointment_plus_id) === String(initialServiceId)
          );
          if (match) setSelectedService(match);
        } else if (servicesData.length > 0) {
          const trial = servicesData.find((s) => s.is_free_trial) || servicesData[0];
          setSelectedService(trial);
        }
      } catch (err: any) {
        setErrorMessage(isAr ? "تعذر تحميل قائمة الدروس والمدرسين." : "Unable to load services and teachers.");
      } finally {
        setLoadingServices(false);
      }
    }
    init();
  }, [initialServiceId, isAr]);

  // 2. Load Availability whenever selectedService or selectedTeacher changes
  useEffect(() => {
    if (!selectedService) return;
    const currentService = selectedService;

    async function fetchSlots() {
      try {
        setLoadingAvailability(true);
        setErrorMessage(null);

        const teacherId = selectedTeacher === "any" ? null : selectedTeacher?.id;
        const res = await publicBookingApi.getAvailability(currentService.id, teacherId);

        setAvailability(res);

        // Auto select first available date if current date is not in list
        if (res.available_dates && res.available_dates.length > 0) {
          if (!res.available_dates.includes(selectedDate)) {
            setSelectedDate(res.available_dates[0]);
          }
        } else {
          setSelectedDate("");
          setSelectedSlot(null);
        }
      } catch (err: any) {
        setErrorMessage(
          isAr
            ? "تعذر تحميل المواعيد المتاحة حالياً، يرجى المحاولة بعد قليل."
            : "Failed to load open slots. Please try again shortly."
        );
      } finally {
        setLoadingAvailability(false);
      }
    }

    fetchSlots();
  }, [selectedService, selectedTeacher, isAr]);

  // Current slots for chosen date
  const slotsForDate = useMemo(() => {
    if (!availability || !selectedDate) return [];
    return availability.slots_by_date[selectedDate] || [];
  }, [availability, selectedDate]);

  // Submit Booking
  async function handleBookSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedSlot || !selectedDate) return;

    if (!firstName.trim() || !email.trim() || !phone.trim()) {
      setErrorMessage(isAr ? "يرجى إكمال جميع الحقول الإلزامية." : "Please fill in all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      const result = await publicBookingApi.bookLesson({
        service_id: selectedService.id,
        teacher_id: selectedTeacher === "any" ? selectedSlot.teacher_id : selectedTeacher?.id,
        date: selectedDate,
        start_time: selectedSlot.start_time || `${selectedSlot.time}:00`,
        first_name: firstName,
        last_name: lastName,
        student_email: email,
        student_phone: phone,
        notes: notes,
      });

      setBookingResult(result);
      setStep(6); // Success screen
    } catch (err: any) {
      const msg = err.message || "";
      // Handle 409 conflict
      if (msg.includes("already booked") || msg.includes("no longer available") || msg.includes("409")) {
        setErrorMessage(
          isAr
            ? "عفواً، لقد تم حجز هذا الموعد للتو بواسطة طالب آخر! يرجى اختيار موعد آخر."
            : "Oops! This time slot was just booked by someone else. Please choose another slot."
        );
        // Jump back to slot selection
        setStep(4);
      } else {
        setErrorMessage(msg || (isAr ? "حدث خطأ أثناء تأكيد الحجز." : "An error occurred during booking."));
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Format date helper
  function formatDateLabel(dateStr: string) {
    try {
      const d = new Date(dateStr + "T00:00:00");
      return {
        weekday: d.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "short" }),
        day: d.toLocaleDateString(isAr ? "ar-EG" : "en-US", { day: "numeric" }),
        month: d.toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short" }),
      };
    } catch {
      return { weekday: "", day: dateStr, month: "" };
    }
  }

  if (loadingServices) {
    return (
      <div className="w-full max-w-4xl mx-auto p-12 text-center bg-white rounded-3xl shadow-xl border border-gray-100">
        <div className="w-12 h-12 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600 font-medium">{isAr ? "جاري تحميل جدول الحجز..." : "Loading booking schedule..."}</p>
      </div>
    );
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className={`w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden font-sans ${className}`}
    >
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-900 text-white p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
              <span>★</span> {isAr ? "درس تجريبي مجاني 1-على-1" : "Free 1-on-1 Trial Lesson"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {isAr ? "احجز درسك المجاني المباشر" : "Book Your Free Live Arabic Lesson"}
            </h2>
            <p className="text-amber-100 text-sm sm:text-base mt-1">
              {isAr
                ? "مع نخبة من مدرسي أكاديمية الفصحى المعتمدين من القاهرة."
                : "With certified native Arabic educators live from Cairo."}
            </p>
          </div>

          {/* Timezone Indicator */}
          <div className="self-start sm:self-auto bg-black/20 backdrop-blur-md px-3.5 py-1.5 rounded-xl text-xs text-amber-200 border border-white/10 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{isAr ? "توقيتك المحلي:" : "Your Timezone:"}</span>
            <span className="font-semibold text-white">{userTimezone}</span>
          </div>
        </div>

        {/* Steps Progress Bar */}
        {step < 6 && (
          <div className="mt-8 flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 h-1 bg-white/20 z-0" />
            {[
              { num: 1, label: isAr ? "الدرس" : "Lesson" },
              { num: 2, label: isAr ? "المدرس" : "Teacher" },
              { num: 3, label: isAr ? "الموعد" : "Time" },
              { num: 4, label: isAr ? "بياناتك" : "Details" },
              { num: 5, label: isAr ? "تأكيد" : "Review" },
            ].map((s) => {
              const currentStepGroup = step === 3 || step === 4 ? 3 : step === 5 ? 4 : step === 6 ? 5 : step;
              const isPassed = currentStepGroup > s.num;
              const isCurrent = currentStepGroup === s.num;

              return (
                <div key={s.num} className="relative z-10 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (isPassed) {
                        if (s.num === 1) setStep(1);
                        if (s.num === 2) setStep(2);
                        if (s.num === 3) setStep(3);
                        if (s.num === 4) setStep(5);
                      }
                    }}
                    disabled={!isPassed}
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all shadow-md ${
                      isCurrent
                        ? "bg-white text-amber-900 ring-4 ring-amber-400/50 scale-110"
                        : isPassed
                        ? "bg-amber-400 text-amber-950 cursor-pointer"
                        : "bg-white/30 text-white cursor-not-allowed"
                    }`}
                  >
                    {isPassed ? "✓" : s.num}
                  </button>
                  <span
                    className={`text-[11px] sm:text-xs font-medium mt-1.5 transition-colors hidden sm:block ${
                      isCurrent ? "text-white font-bold" : isPassed ? "text-amber-200" : "text-white/60"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="m-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-3">
          <span className="text-lg">⚠️</span>
          <div className="flex-1 font-medium">{errorMessage}</div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-800 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Step Content */}
      <div className="p-6 sm:p-8">
        {/* STEP 1: SELECT LESSON / COURSE */}
        {step === 1 && (
          <div>
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-900">{isAr ? "١) اختر نوع الدرس" : "1) Select Lesson Type"}</h3>
              <p className="text-gray-500 text-sm mt-1">
                {isAr
                  ? "جميع الدروس التجريبية مجانية تماماً ومدتها ٥٠ دقيقة مع مدرس خاص."
                  : "All trial lessons are 100% free with a dedicated private instructor."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {services.map((s) => {
                const isSelected = selectedService?.id === s.id;
                return (
                  <div
                    key={s.id}
                    onClick={() => setSelectedService(s)}
                    className={`cursor-pointer p-5 rounded-2xl border-2 transition-all relative ${
                      isSelected
                        ? "border-amber-600 bg-amber-50/50 shadow-md ring-2 ring-amber-600/20"
                        : "border-gray-200 hover:border-amber-300 hover:bg-gray-50/50"
                    }`}
                  >
                    {s.is_free_trial && (
                      <span className="absolute top-3 end-3 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                        {isAr ? "مجاني" : "Free"}
                      </span>
                    )}
                    <h4 className="font-bold text-gray-900 text-base sm:text-lg mb-1">{isAr ? s.name_ar || s.name : s.name}</h4>
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                      {isAr ? s.description_ar || s.description || "درس فردي مباشر لتحديد المستوى وتجربة أسلوب التدريس." : s.description || "Live 1-on-1 private placement and demo lesson."}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-gray-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        ⏱ {s.duration_minutes} {isAr ? "دقيقة" : "mins"}
                      </span>
                      <span>•</span>
                      <span className="text-gray-500">{isAr ? "أونلاين مباشر عبر زووم" : "Live via Zoom"}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!selectedService}
                className="px-8 py-3.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold rounded-2xl shadow-lg transition-all transform hover:-translate-y-0.5"
              >
                {isAr ? "التالي: اختيار المدرس ←" : "Next: Choose Teacher →"}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: SELECT TEACHER */}
        {step === 2 && (
          <div>
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-900">{isAr ? "٢) اختر المدرس" : "2) Select Your Instructor"}</h3>
              <p className="text-gray-500 text-sm mt-1">
                {isAr
                  ? "يمكنك اختيار مدرس معين أو ترك الخيار لأول مدرس متاح في وقتك المفضل."
                  : "Pick a specific teacher or select 'Any Available' for the widest schedule options."}
              </p>
            </div>

            {/* Any Teacher Option */}
            <div
              onClick={() => setSelectedTeacher("any")}
              className={`cursor-pointer p-4 rounded-2xl border-2 mb-4 flex items-center justify-between transition-all ${
                selectedTeacher === "any"
                  ? "border-amber-600 bg-amber-50/50 shadow-md ring-2 ring-amber-600/20"
                  : "border-gray-200 hover:border-amber-300 hover:bg-gray-50/50"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center font-bold text-xl shadow-inner">
                  ✨
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-base">{isAr ? "أي مدرس متاح (موصى به)" : "Any Available Teacher (Fastest)"}</h4>
                  <p className="text-xs text-gray-500">
                    {isAr ? "يمنحك أوسع خيارات في المواعيد والأيام الفاضية." : "Provides the maximum number of open slots across all teachers."}
                  </p>
                </div>
              </div>
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${selectedTeacher === "any" ? "border-amber-600 bg-amber-600 text-white" : "border-gray-300"}`}>
                {selectedTeacher === "any" && "✓"}
              </div>
            </div>

            {/* Teacher Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[460px] overflow-y-auto pr-1">
              {teachers.map((t) => {
                const isSelected = selectedTeacher !== "any" && selectedTeacher?.id === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTeacher(t)}
                    className={`cursor-pointer p-4 rounded-2xl border-2 transition-all relative flex flex-col justify-between ${
                      isSelected
                        ? "border-amber-600 bg-amber-50/50 shadow-md ring-2 ring-amber-600/20"
                        : "border-gray-200 hover:border-amber-300 hover:bg-gray-50/50"
                    }`}
                  >
                    <div>
                      <div className="flex items-start gap-3.5 mb-2.5">
                        <img
                          src={t.photo || "/images/default-avatar.svg"}
                          alt={t.name}
                          className="w-14 h-14 rounded-2xl object-cover bg-gray-100 border border-gray-200"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/images/default-avatar.svg";
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-900 text-base truncate">{t.name}</h4>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-amber-500 text-sm">★</span>
                            <span className="text-xs font-bold text-gray-900">{t.rating_avg.toFixed(1)}</span>
                            <span className="text-[11px] text-gray-400">({t.rating_count} {isAr ? "تقييم" : "reviews"})</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-gray-600 line-clamp-2 mb-2">{isAr ? t.bio_ar || t.bio_en : t.bio_en}</p>

                      {t.specialties && t.specialties.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {t.specialties.slice(0, 2).map((sp, idx) => (
                            <span key={idx} className="bg-gray-100 text-gray-700 text-[10px] px-2 py-0.5 rounded-md font-medium">
                              {sp}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-6 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-2xl font-bold transition-all"
              >
                {isAr ? "← السابق" : "← Back"}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-8 py-3.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl shadow-lg transition-all transform hover:-translate-y-0.5"
              >
                {isAr ? "التالي: اختيار الموعد ←" : "Next: Pick Date & Time →"}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 & 4: SELECT DATE & TIME SLOT */}
        {(step === 3 || step === 4) && (
          <div>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{isAr ? "٣) اختر اليوم والوقت المناسب" : "3) Select Date & Time"}</h3>
                <p className="text-gray-500 text-sm mt-0.5">
                  {isAr
                    ? "الأيام المعروضة هي الأيام التي تحتوي على فترات متاحة فقط."
                    : "Only days with open instructor slots are shown."}
                </p>
              </div>

              {selectedTeacher !== "any" && selectedTeacher && (
                <div className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 text-xs text-amber-900">
                  <span>{isAr ? "المدرس:" : "Instructor:"}</span>
                  <span className="font-bold">{selectedTeacher.name}</span>
                </div>
              )}
            </div>

            {loadingAvailability ? (
              <div className="py-16 text-center">
                <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-gray-500 text-sm">{isAr ? "جاري جلب المواعيد المتاحة..." : "Fetching open slots..."}</p>
              </div>
            ) : !availability?.available_dates || availability.available_dates.length === 0 ? (
              <div className="p-8 text-center bg-gray-50 rounded-2xl border border-gray-200">
                <p className="text-gray-600 font-medium mb-3">
                  {isAr ? "لا توجد مواعيد متاحة في الأيام القادمة لهذا الاختيار." : "No open slots found for this selection in the next 14 days."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTeacher("any");
                    setStep(2);
                  }}
                  className="px-5 py-2.5 bg-amber-600 text-white rounded-xl text-xs font-bold shadow hover:bg-amber-700"
                >
                  {isAr ? "اختيار أي مدرس متاح" : "Try Any Available Teacher"}
                </button>
              </div>
            ) : (
              <div>
                {/* Horizontal Date Picker */}
                <div className="flex gap-2.5 overflow-x-auto pb-3 mb-6 scrollbar-thin">
                  {availability.available_dates.map((dateStr) => {
                    const isSelected = selectedDate === dateStr;
                    const { weekday, day, month } = formatDateLabel(dateStr);
                    const slotCount = availability.slots_by_date[dateStr]?.length || 0;

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setSelectedSlot(null);
                        }}
                        className={`flex-shrink-0 min-w-[76px] p-3 rounded-2xl border-2 text-center transition-all ${
                          isSelected
                            ? "border-amber-600 bg-amber-600 text-white shadow-md scale-105"
                            : "border-gray-200 bg-white hover:border-amber-300 text-gray-800"
                        }`}
                      >
                        <div className={`text-[11px] uppercase tracking-wider font-semibold ${isSelected ? "text-amber-100" : "text-gray-400"}`}>
                          {weekday}
                        </div>
                        <div className="text-xl font-extrabold my-0.5">{day}</div>
                        <div className={`text-[11px] ${isSelected ? "text-amber-100" : "text-gray-500"}`}>{month}</div>
                        <div className={`text-[9px] mt-1 px-1.5 py-0.5 rounded-full inline-block font-bold ${isSelected ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"}`}>
                          {slotCount} {isAr ? "أوقات" : "slots"}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Available Slots Grid */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-bold text-gray-800">
                      {isAr ? "الأوقات المتاحة لهذا اليوم:" : "Available Times for Selected Day:"}
                    </h4>
                    <span className="text-xs text-gray-400 font-medium">
                      ⏱ {isAr ? "بتوقيتك المحلي" : "In your local time"} ({userTimezone})
                    </span>
                  </div>

                  {slotsForDate.length === 0 ? (
                    <p className="text-sm text-gray-500 py-6 text-center">{isAr ? "لا توجد أوقات في هذا اليوم، اختر يوماً آخر." : "No slots on this date."}</p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-60 overflow-y-auto pr-1">
                      {slotsForDate.map((slot, idx) => {
                        const isSlotSelected = selectedSlot?.start_minutes === slot.start_minutes && selectedSlot?.date === slot.date;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`py-3 px-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center border-2 ${
                              isSlotSelected
                                ? "border-amber-600 bg-amber-600 text-white shadow-md scale-105"
                                : "border-gray-200 bg-white hover:border-amber-400 hover:bg-amber-50/50 text-gray-800"
                            }`}
                          >
                            <span className="text-sm">{slot.time}</span>
                            {selectedTeacher === "any" && slot.teacher_name && (
                              <span className={`text-[9px] truncate max-w-[80px] mt-0.5 ${isSlotSelected ? "text-amber-100" : "text-gray-400"}`}>
                                {slot.teacher_name.split(" ")[0]}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="mt-8 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-2xl font-bold transition-all"
              >
                {isAr ? "← السابق" : "← Back"}
              </button>
              <button
                type="button"
                onClick={() => setStep(5)}
                disabled={!selectedSlot}
                className="px-8 py-3.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold rounded-2xl shadow-lg transition-all transform hover:-translate-y-0.5"
              >
                {isAr ? "التالي: بيانات الحجز ←" : "Next: Your Details →"}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: STUDENT CONTACT DETAILS */}
        {step === 5 && (
          <form onSubmit={handleBookSubmit}>
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-900">{isAr ? "٤) أدخل بياناتك لتأكيد الحجز" : "4) Enter Your Details"}</h3>
              <p className="text-gray-500 text-sm mt-1">
                {isAr
                  ? "سنرسل رابط حصة الزووم وتفاصيل الموعد مباشرة إلى بريدك الإلكتروني."
                  : "We'll send your live Zoom link and appointment confirmation straight to your inbox."}
              </p>
            </div>

            {/* Selected Summary Badge */}
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="font-bold text-amber-900">{isAr ? "الدرس:" : "Lesson:"}</span>
                <span className="text-gray-800">{isAr ? selectedService?.name_ar || selectedService?.name : selectedService?.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-amber-900">{isAr ? "الموعد:" : "Time:"}</span>
                <span className="text-gray-800 font-semibold">{selectedDate} @ {selectedSlot?.time}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-amber-900">{isAr ? "المدرس:" : "Teacher:"}</span>
                <span className="text-gray-800">{selectedSlot?.teacher_name || (isAr ? "معلم معتمد" : "Certified Teacher")}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">{isAr ? "الاسم الأول *" : "First Name *"}</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder={isAr ? "مثال: أحمد" : "e.g. John"}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">{isAr ? "اسم العائلة" : "Last Name"}</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder={isAr ? "مثال: محمود" : "e.g. Smith"}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">{isAr ? "البريد الإلكتروني *" : "Email Address *"}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  {isAr ? "مسموح بدرس تجريبي مجاني واحد لكل بريد إلكتروني." : "One free trial lesson per person/email."}
                </span>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">{isAr ? "رقم الهاتف / الواتساب *" : "Phone / WhatsApp *"}</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 0199 / +966 ..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">{isAr ? "ملاحظات إضافية أو مستواك الحالي (اختياري)" : "Notes or Arabic Level (Optional)"}</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isAr ? "مثال: مبتدئ تماماً، أرغب في التركيز على المحادثة أو القراءة..." : "e.g. Complete beginner, interested in Quranic Arabic or dialect..."}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
              />
            </div>

            <div className="mt-8 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={submitting}
                className="px-6 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-2xl font-bold transition-all"
              >
                {isAr ? "← السابق" : "← Back"}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-9 py-4 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 disabled:opacity-50 text-white font-extrabold text-base rounded-2xl shadow-xl transition-all transform hover:-translate-y-0.5 flex items-center gap-3"
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{isAr ? "جاري تأكيد الحجز..." : "Confirming Reservation..."}</span>
                  </>
                ) : (
                  <span>{isAr ? "تأكيد الحجز المجاني الآن ✓" : "Confirm Free Booking Now ✓"}</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 6: CONFIRMATION SUCCESS SCREEN */}
        {step === 6 && bookingResult && (
          <div className="py-8 text-center max-w-lg mx-auto">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 text-4xl rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-inner animate-bounce">
              ✓
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">
              {isAr ? "تم تأكيد حجز درسك المجاني بنجاح!" : "Your Free Lesson is Confirmed!"}
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              {isAr
                ? "أرسلنا بريداً إلكترونياً بالتأكيد ورابط الحصة المباشرة. نتطلع للقائك قريباً!"
                : "A confirmation email with the Zoom meeting link has been sent to your email address."}
            </p>

            {/* Ticket Card */}
            <div className="bg-gray-50 rounded-3xl p-6 border-2 border-dashed border-gray-200 text-start space-y-3 mb-8">
              <div className="flex justify-between items-center border-b pb-3 border-gray-200">
                <span className="text-xs text-gray-500">{isAr ? "رقم التأكيد" : "Confirmation #"}</span>
                <span className="font-mono font-bold text-amber-700 text-sm">{bookingResult.confirmation_id}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-3 border-gray-200">
                <span className="text-xs text-gray-500">{isAr ? "الدرس" : "Lesson"}</span>
                <span className="font-bold text-gray-900 text-sm">{bookingResult.service_name}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-3 border-gray-200">
                <span className="text-xs text-gray-500">{isAr ? "المدرس" : "Instructor"}</span>
                <span className="font-bold text-gray-900 text-sm">{bookingResult.teacher_name}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-3 border-gray-200">
                <span className="text-xs text-gray-500">{isAr ? "التاريخ والوقت" : "Date & Time"}</span>
                <span className="font-bold text-emerald-700 text-sm">{bookingResult.date} @ {bookingResult.start_time} ({userTimezone})</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">{isAr ? "اسم الطالب" : "Student"}</span>
                <span className="font-semibold text-gray-800 text-sm">{bookingResult.student_name}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href="/"
                className="px-6 py-3 bg-gray-900 hover:bg-black text-white text-sm font-bold rounded-2xl shadow transition-all"
              >
                {isAr ? "العودة للرئيسية" : "Back to Home"}
              </a>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setBookingResult(null);
                  setSelectedSlot(null);
                }}
                className="px-6 py-3 border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-bold rounded-2xl transition-all"
              >
                {isAr ? "حجز درس آخر" : "Book Another Lesson"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
