import { apiGet, apiPost } from "./apiFetch";

export interface BookingServiceItem {
  id: number;
  name: string;
  name_ar: string;
  description: string | null;
  description_ar: string | null;
  duration_minutes: number;
  price: number;
  is_free_trial: boolean;
  appointment_plus_id: string;
}

export interface TeacherCard {
  id: number;
  name: string;
  photo: string;
  bio_en: string;
  bio_ar: string;
  specialties: string[];
  languages: string[];
  intro_video_url?: string | null;
  rating_avg: number;
  rating_count: number;
}

export interface SlotItem {
  date: string;
  time: string;
  start_time: string;
  start_minutes: number;
  teacher_id: number;
  employee_id: string;
  teacher_name: string;
  teacher_photo: string;
  rating_avg: number;
}

export interface AvailabilityResponse {
  service_id: number;
  duration_minutes: number;
  available_dates: string[];
  slots_by_date: Record<string, SlotItem[]>;
  total_slots: number;
}

export interface BookingPayload {
  service_id: number | string;
  teacher_id?: number | string | null;
  date: string;
  start_time: string;
  first_name: string;
  last_name?: string;
  student_email: string;
  student_phone: string;
  notes?: string;
}

export interface BookingResult {
  appointment_id: number;
  confirmation_id: string;
  date: string;
  start_time: string;
  end_time: string;
  service_name: string;
  teacher_name: string;
  teacher_photo: string;
  student_name: string;
  student_email: string;
  status: string;
}

export const publicBookingApi = {
  async getServices(): Promise<BookingServiceItem[]> {
    const res = await apiGet<{ success: boolean; data: BookingServiceItem[] }>("/api/v1/public/booking/services");
    return res.data || [];
  },

  async getTeachers(serviceId?: number): Promise<TeacherCard[]> {
    const query = serviceId ? `?service=${serviceId}` : "";
    const res = await apiGet<{ success: boolean; data: TeacherCard[] }>(`/api/v1/public/booking/teachers${query}`);
    return res.data || [];
  },

  async getAvailability(serviceId: number | string, teacherId?: number | string | null, fromDate?: string, days = 14): Promise<AvailabilityResponse> {
    const params = new URLSearchParams();
    params.set("service", String(serviceId));
    if (teacherId && teacherId !== "any") {
      params.set("teacher", String(teacherId));
    }
    if (fromDate) {
      params.set("from", fromDate);
    }
    params.set("days", String(days));

    const res = await apiGet<{ success: boolean; data: AvailabilityResponse }>(`/api/v1/public/booking/availability?${params.toString()}`);
    return res.data;
  },

  async bookLesson(payload: BookingPayload): Promise<BookingResult> {
    const res = await apiPost<{ success: boolean; message: string; data: BookingResult }>("/api/v1/public/booking", payload);
    return res.data;
  },
};
