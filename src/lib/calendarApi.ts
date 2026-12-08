/**
 * calendarApi.ts
 *
 * Thin fetch-wrapper for the Laravel Calendar API.
 * Primary source: AppointmentPlus API (live).
 * Fallback: local MySQL cache.
 */

import type {
  BookingApiResponse,
  BookingPayload,
  CalendarApiResponse,
  CalendarTeacher,
  TeachersApiResponse,
} from "@/types/calendar";

export interface LiveSlot {
  date: string;
  start_time: string;  // HH:MM:SS
  start_label: string; // HH:MM  (display)
  employee_id: string | null;
  service_id: string | null;
  location_id: string | null;
}

export interface SlotsApiResponse {
  success: boolean;
  data: LiveSlot[];
  meta: {
    source: string;
    teacher_id: number;
    date: string;
    count: number;
  };
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("aa_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiFetch<T>(path: string): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    // Next.js cache — revalidate every 60 s so the UI feels fresh
    // but doesn't hammer the DB on every render.
    next: { revalidate: 60 },
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!res.ok) {
    throw new Error(`Calendar API error ${res.status}: ${url}`);
  }

  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// Public API functions
// ---------------------------------------------------------------------------

/**
 * Fetch all active teachers — live from AP, fallback to local cache.
 */
export async function fetchTeachers(): Promise<TeachersApiResponse> {
  return apiFetch<TeachersApiResponse>("/api/v1/calendar/teachers");
}

/**
 * Fetch live available slots for a specific teacher on a specific date.
 * Calls AppointmentPlus GetOpenSlots. Falls back to local DB on timeout.
 */
export async function fetchSlots(
  teacherId: number,
  date: string,
): Promise<SlotsApiResponse> {
  const params = new URLSearchParams({
    teacher_id: String(teacherId),
    date,
  });
  const url = `${API_BASE}/api/v1/calendar/slots?${params}`;
  const res = await fetch(url, { cache: "no-store" }); // always fresh
  if (!res.ok) {
    throw new Error(`Slots API error ${res.status}`);
  }
  return res.json() as Promise<SlotsApiResponse>;
}

/**
 * Fetch unified calendar data (teachers + appointments + available_slots)
 * for the given date range and optional teacher filter.
 */
export async function fetchCalendar(
  startDate: string,
  endDate: string,
  teacherId?: number | null,
  refresh?: boolean,
  includeCancelled?: boolean,
): Promise<CalendarApiResponse> {
  const params = new URLSearchParams({
    start_date: startDate,
    end_date: endDate,
  });

  if (teacherId != null) {
    params.set("teacher_id", String(teacherId));
  }
  if (refresh) {
    params.set("refresh", "1");
  }
  // Always request cancelled/completed appointments for admin calendar views
  if (includeCancelled !== false) {
    params.set("include_cancelled", "1");
  }

  const url = `${API_BASE}/api/v1/calendar?${params}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Calendar API error ${res.status}: ${url}`);
  }
  return res.json() as Promise<CalendarApiResponse>;
}

/**
 * Book an appointment directly with AppointmentPlus and local backend.
 */
export async function bookAppointment(
  payload: BookingPayload,
): Promise<BookingApiResponse> {
  const url = `${API_BASE}/api/v1/calendar/book`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to book appointment.");
  }

  return json as BookingApiResponse;
}

export interface UpdateWorkingHoursResponse {
  success: boolean;
  message: string;
  data: CalendarTeacher;
}

/**
 * Update teacher weekly working hours and off days.
 */
export async function updateTeacherWorkingHours(
  teacherId: number,
  schedule: Record<
    string,
    {
      is_off: boolean;
      start_time?: string;
      end_time?: string;
    }
  >,
): Promise<UpdateWorkingHoursResponse> {
  const url = `${API_BASE}/api/v1/calendar/teachers/${teacherId}/working-hours`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ schedule }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to update working hours.");
  }

  return json as UpdateWorkingHoursResponse;
}

export interface TeacherDetailResponse {
  success: boolean;
  data: CalendarTeacher & {
    upcoming_appointments?: any[];
    total_appointments_count?: number;
  };
}

/**
 * Fetch single teacher details by ID or Employee ID.
 */
export async function fetchTeacher(
  id: number | string,
): Promise<TeacherDetailResponse> {
  const url = `${API_BASE}/api/v1/teachers/${id}`;
  const res = await fetch(url, {
    cache: "no-store",
    headers: {
      ...getAuthHeaders(),
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to load teacher #${id}`);
  }
  return res.json() as Promise<TeacherDetailResponse>;
}

/**
 * Update teacher profile information.
 */
export async function updateTeacherProfile(
  id: number | string,
  payload: Partial<CalendarTeacher>,
): Promise<{ success: boolean; message: string; data: CalendarTeacher }> {
  const url = `${API_BASE}/api/v1/teachers/${id}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to update teacher profile.");
  }
  return json;
}

/**
 * Trigger staff sync from AppointmentPlus.
 */
export async function syncTeachersStaff(): Promise<{ success: boolean; message: string; data: any }> {
  const url = `${API_BASE}/api/v1/teachers/sync`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      ...getAuthHeaders(),
    },
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Sync failed.");
  }
  return json;
}

/**
 * Create a new teacher in backend database.
 */
export async function createTeacher(
  payload: {
    first_name: string;
    middle_name?: string;
    last_name: string;
    screen_name?: string;
    email?: string;
    cell_phone?: string;
    work_phone?: string;
    user_group?: string;
    status?: string;
    schedule?: Record<string, { is_off: boolean; start_time?: string; end_time?: string }>;
  }
): Promise<{ success: boolean; message: string; data: CalendarTeacher }> {
  const url = `${API_BASE}/api/v1/teachers`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to create teacher.");
  }
  return json;
}
