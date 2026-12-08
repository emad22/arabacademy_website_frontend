import TeacherProfileDetail from "@/components/teachers/TeacherProfileDetail";
import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Teacher Profile & Schedule | Arab Academy",
  description: "Manage instructor profile, weekly schedule, and working hours.",
};

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export default async function TeacherDetailPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return (
    <div className="py-2">
      <TeacherProfileDetail teacherId={id} />
    </div>
  );
}
