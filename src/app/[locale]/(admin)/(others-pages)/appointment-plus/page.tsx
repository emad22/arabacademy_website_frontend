import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import AppointmentPlusWorkspace from "@/components/appointment-plus/AppointmentPlusWorkspace";
import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Appointment Plus | Arab Academy",
  description:
    "Unified AppointmentPlus & DaySmart hub for calendar, appointments, teachers, students, courses, locations, and real-time synchronization.",
};

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function AppointmentPlusPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div>
      <PageBreadcrumb pageTitle="Appointment Plus" />

      <div className="mt-4">
        <AppointmentPlusWorkspace />
      </div>
    </div>
  );
}
