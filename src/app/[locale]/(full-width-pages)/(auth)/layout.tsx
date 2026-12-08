import GridShape from "@/components/common/GridShape";
import ThemeTogglerTwo from "@/components/common/ThemeTogglerTwo";

import { ThemeProvider } from "@/context/ThemeContext";
import Image from "next/image";
import Link from "next/link";
import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative p-6 bg-white z-1 dark:bg-gray-900 sm:p-0">
      <ThemeProvider>
        <div className="relative flex lg:flex-row w-full h-screen justify-center flex-col  dark:bg-gray-900 sm:p-0">
          {children}
          <div className="lg:w-1/2 w-full h-full bg-brand-950 dark:bg-white/5 lg:grid items-center hidden">
            <div className="relative items-center justify-center  flex z-1">
              {/* <!-- ===== Common Grid Shape Start ===== --> */}
              <GridShape />
              <div className="flex flex-col items-center max-w-sm text-center px-6">
                <Link href="/" className="block mb-6">
                  <Image
                    width={220}
                    height={50}
                    src="/images/logo/logo-dark.jpg"
                    alt="Arab Academy Logo"
                    priority
                    style={{ width: "auto", height: "45px", objectFit: "contain" }}
                  />
                </Link>
                <h3 className="text-xl font-bold text-white mb-2">Arab Academy CMS & LMS Portal</h3>
                <p className="text-sm text-rose-200/80">
                  Comprehensive management platform for pages, courses, schedules, teachers, and students.
                </p>
              </div>
            </div>
          </div>
          <div className="fixed bottom-6 right-6 z-50 hidden sm:block">
            <ThemeTogglerTwo />
          </div>
        </div>
      </ThemeProvider>
    </div>
  );
}
