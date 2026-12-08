// ---------------------------------------------------------------------------
// Calendar API Types
// Mirrors the Laravel GET /api/v1/calendar response shape.
// ---------------------------------------------------------------------------

// ── Teacher ─────────────────────────────────────────────────────────────────

export interface TeacherDaySchedule {
  is_off: boolean;
  first_appt_minutes: number;
  last_appt_minutes: number;
  start_time: string;
  end_time: string;
}

export interface CalendarTeacher {
  id: number;
  appointment_plus_employee_id: string | null;
  appointment_plus_c_id: string | null;
  name: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  screen_name?: string | null;
  display_name?: string | null;
  email: string | null;
  phone?: string | null;
  cell_phone?: string | null;
  work_phone?: string | null;
  status: string;
  sort_order?: number;
  user_group?: string | null;
  access_type?: string | null;
  location_id: string | null;
  timezone_id: string | null;
  picture_link: string | null;
  bio?: string | null;
  notes?: string | null;
  schedule?: Record<string, TeacherDaySchedule>;
}

// ── Appointment ──────────────────────────────────────────────────────────────

export interface AppointmentStudent {
  customer_id: string | null;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  name: string;
  email: string | null;
}

export interface AppointmentService {
  id: string | null;
  name: string | null;
}

export interface AppointmentStatus {
  id: string | null;
  description: string | null;
  type: string | null;
}

export interface AppointmentTimezone {
  name: string | null;
  utc_offset: string | null;
  abbreviation: string | null;
}

export interface CalendarAppointment {
  id: number;
  appointment_plus_id: string | null;
  global_id: string | null;
  teacher: {
    id: number | null;
    employee_id: string | null;
    name: string | null;
  };
  student: AppointmentStudent;
  service: AppointmentService;
  date: string | null;          // "YYYY-MM-DD"
  start_time: string | null;    // "HH:MM:SS"
  end_time: string | null;      // "HH:MM:SS"
  status: AppointmentStatus;
  recurrence_id: string | null;
  timezone: AppointmentTimezone;
}

// ── Available Slot ───────────────────────────────────────────────────────────

export interface CalendarSlot {
  id: number;
  teacher_id: number | null;
  employee_id: string | null;
  location_id: string | null;
  service_id: string | null;
  date: string | null;          // "YYYY-MM-DD"
  start_time: string | null;    // "HH:MM:SS"
  timezone: AppointmentTimezone;
}

// ── API Response ─────────────────────────────────────────────────────────────

export interface CalendarApiMeta {
  source: "local_cache" | string;
  period: {
    start_date: string;
    end_date: string;
  };
  counts: {
    teachers: number;
    appointments: number;
    available_slots: number;
  };
}

export interface CalendarApiData {
  teachers: CalendarTeacher[];
  appointments: CalendarAppointment[];
  available_slots: CalendarSlot[];
}

export interface CalendarApiResponse {
  success: boolean;
  data: CalendarApiData;
  meta: CalendarApiMeta;
}

export interface TeachersApiResponse {
  success: boolean;
  data: CalendarTeacher[];
  meta: {
    source: string;
    count: number;
  };
}

// ── Booking Payload & Response ────────────────────────────────────────────────

export interface BookingPayload {
  teacher_id: number;
  date: string;
  start_time: string;
  student_name: string;
  student_email: string;
  student_phone?: string;
  service_name?: string;
  notes?: string;
  duration_minutes?: number;
}

export interface BookingApiResponse {
  success: boolean;
  message: string;
  data?: {
    appointment: {
      id: number;
      appointment_plus_id: string;
      date: string;
      start_time: string;
      end_time: string;
      teacher: {
        id: number;
        name: string;
      };
      student: {
        name: string;
        email: string;
      };
      status: string;
    };
    appointment_plus_synced: boolean;
  };
  error?: string;
}

