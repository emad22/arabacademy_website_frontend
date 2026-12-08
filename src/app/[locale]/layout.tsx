import { SidebarProvider } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AnimationObserver } from "@/components/common/AnimationObserver";
import { isRtl } from "@/i18n/languages";
import { type Locale, routing } from "@/i18n/routing";
import "flatpickr/dist/flatpickr.css";
import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Outfit } from "next/font/google";
import { notFound } from "next/navigation";
import "simplebar-react/dist/simplebar.min.css";
import "swiper/css/bundle";
import "../globals.css";
import "@/builder/style/motion.css";
import "@/styles/animations.css";
import type { Metadata, Viewport } from "next";
import { getPublicSettings } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const faviconUrl = settings.favicon_url || "/favicon.ico";
  const siteName = settings.site_name || "Arab Academy";
  const siteDescription = settings.site_description || "";
  return {
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description: siteDescription || undefined,
    icons: {
      icon: faviconUrl,
      shortcut: faviconUrl,
      apple: faviconUrl,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const outfit = Outfit({
  subsets: ["latin"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <html lang={locale} dir={isRtl(locale as Locale) ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,400&display=swap" rel="stylesheet" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var html = document.documentElement;
                  if (html) {
                    html.removeAttribute('webcrx');
                    html.removeAttribute('webcrx-bridged');
                  }
                } catch(e){}
                var orig = console.error;
                console.error = function() {
                  var str = "";
                  for (var i = 0; i < arguments.length; i++) {
                    try {
                      str += " " + (typeof arguments[i] === "object" ? JSON.stringify(arguments[i]) : String(arguments[i]));
                    } catch(e){}
                  }
                  if (str.indexOf("webcrx") !== -1 || str.indexOf("webcrx-bridged") !== -1) {
                    return;
                  }
                  return orig.apply(console, arguments);
                };
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${outfit.className} dark:bg-gray-900 overflow-x-hidden max-w-full`}
        suppressHydrationWarning
      >
        <NextIntlClientProvider>
          <ThemeProvider>
            <AnimationObserver />
            <SidebarProvider>{children}</SidebarProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
