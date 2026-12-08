// ─────────────────────────────────────────────────────────────────────────────
// Menu Types — shared between PublicHeader (frontend) and MenuEditor (admin)
// ─────────────────────────────────────────────────────────────────────────────

export type DisplayType = "link" | "dropdown" | "mega" | "courses_mega";

export interface MegaFeatured {
  position?: "left" | "right";
  image?: string;
  title?: string;
  description?: string;
  button_text?: string;
  button_url?: string;
}

export interface CourseLevelItem {
  code: string;
  name: string;
  link: string;
}

export interface CoursesProgram {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  emoji?: string;
  description?: string;
  viewAllText: string;
  viewAllLink: string;
  beginner: CourseLevelItem[];
  intermediate: CourseLevelItem[];
  advanced: CourseLevelItem[];
}

export interface CoursesMegaSettings {
  programs: CoursesProgram[];
  alpt_link: string;
  cairo_link: string;
  promo_image: string;
  promo_title: string;
  promo_desc: string;
  promo_btn_text: string;
  promo_btn_link: string;
  bottom_tip: string;
  bottom_pricing_link: string;
  bottom_all_link: string;
}

export const DEFAULT_COURSES_MEGA: CoursesMegaSettings = {
  programs: [
    {
      id: "msa",
      title: "Modern Standard Arabic",
      subtitle: "Alphabet to advanced",
      badge: "17 levels",
      emoji: "📖",
      description: "The formal Arabic of books, news and 22 countries.",
      beginner: [
        { code: "MSA 100", name: "The alphabet", link: "/courses/modern-standard-arabic" },
        { code: "MSA 101", name: "Everyday situations", link: "/courses/modern-standard-arabic" },
        { code: "MSA 102", name: "Travel & work basics", link: "/courses/modern-standard-arabic" },
      ],
      intermediate: [
        { code: "MSA 103", name: "Bridge to intermediate", link: "/courses/modern-standard-arabic" },
        { code: "MSA 201", name: "Society & daily life", link: "/courses/modern-standard-arabic" },
        { code: "MSA 202", name: "Health & markets", link: "/courses/modern-standard-arabic" },
      ],
      advanced: [
        { code: "MSA 301", name: "Media & current affairs", link: "/courses/modern-standard-arabic" },
        { code: "MSA 401", name: "Formal vs. spoken", link: "/courses/modern-standard-arabic" },
        { code: "MSA 601", name: "Literature & politics", link: "/courses/modern-standard-arabic" },
      ],
      viewAllText: "View all MSA courses →",
      viewAllLink: "/courses/modern-standard-arabic",
    },
    {
      id: "eca",
      title: "Egyptian Arabic",
      subtitle: "Speak like a local in Cairo",
      badge: "12 levels",
      emoji: "💬",
      description: "The most understood spoken dialect across the Arab world.",
      beginner: [
        { code: "ECA 101", name: "Greetings & café talk", link: "/courses/egyptian-colloquial" },
        { code: "ECA 102", name: "Taxi, shopping & streets", link: "/courses/egyptian-colloquial" },
        { code: "ECA 103", name: "Family & social life", link: "/courses/egyptian-colloquial" },
      ],
      intermediate: [
        { code: "ECA 201", name: "Storytelling & past tense", link: "/courses/egyptian-colloquial" },
        { code: "ECA 202", name: "Humor & Egyptian idioms", link: "/courses/egyptian-colloquial" },
        { code: "ECA 203", name: "Movies & songs immersion", link: "/courses/egyptian-colloquial" },
      ],
      advanced: [
        { code: "ECA 301", name: "Work & professional life", link: "/courses/egyptian-colloquial" },
        { code: "ECA 302", name: "Debates & social issues", link: "/courses/egyptian-colloquial" },
        { code: "ECA 303", name: "Native mastery & nuance", link: "/courses/egyptian-colloquial" },
      ],
      viewAllText: "View all Egyptian courses →",
      viewAllLink: "/courses/egyptian-colloquial",
    },
    {
      id: "teens",
      title: "Arabic for Teens",
      subtitle: "GCSE & Ab Initio",
      badge: "8 levels",
      emoji: "🎓",
      description: "Curriculum-aligned courses for students aged 13-18.",
      beginner: [
        { code: "Teens 100", name: "Alphabet & pronunciation", link: "/courses/kids-teens" },
        { code: "Teens 101", name: "School, hobbies & friends", link: "/courses/kids-teens" },
        { code: "Teens 102", name: "Conversational foundations", link: "/courses/kids-teens" },
      ],
      intermediate: [
        { code: "GCSE Prep", name: "GCSE Exam Preparation", link: "/courses/kids-teens" },
        { code: "IB Prep", name: "IB Arabic Ab Initio", link: "/courses/kids-teens" },
        { code: "Teens 201", name: "Youth culture & essays", link: "/courses/kids-teens" },
      ],
      advanced: [
        { code: "Teens 301", name: "Media & current events", link: "/courses/kids-teens" },
        { code: "Teens 401", name: "Advanced debate & speech", link: "/courses/kids-teens" },
        { code: "Teens Honors", name: "Pre-university Arabic", link: "/courses/kids-teens" },
      ],
      viewAllText: "View all Teen courses →",
      viewAllLink: "/courses/kids-teens",
    },
    {
      id: "kids",
      title: "Arabic for Kids",
      subtitle: "Kindergarten to grade 5",
      badge: "6 levels",
      emoji: "👶",
      description: "Fun, gamified lessons with native certified teachers.",
      beginner: [
        { code: "Kids 101", name: "Little Explorers Alphabet", link: "/courses/kids-teens" },
        { code: "Kids 102", name: "Animals, colors & songs", link: "/courses/kids-teens" },
        { code: "Kids 103", name: "Family & daily routines", link: "/courses/kids-teens" },
      ],
      intermediate: [
        { code: "Kids 201", name: "Interactive story books", link: "/courses/kids-teens" },
        { code: "Kids 202", name: "Junior reading & writing", link: "/courses/kids-teens" },
        { code: "Kids 203", name: "My school & adventures", link: "/courses/kids-teens" },
      ],
      advanced: [
        { code: "Kids Quran", name: "Junior Quran & Tajweed", link: "/courses/quranic-arabic" },
        { code: "Kids 301", name: "Fluent young speaker", link: "/courses/kids-teens" },
        { code: "Kids 302", name: "Creative writing in Arabic", link: "/courses/kids-teens" },
      ],
      viewAllText: "View all Kids courses →",
      viewAllLink: "/courses/kids-teens",
    },
  ],
  alpt_link: "/alpt",
  cairo_link: "/arabic-in-cairo",
  promo_image: "/images/cards/card-01.jpg",
  promo_title: "Not sure where to start?",
  promo_desc: "Find your level in a free 30-minute lesson.",
  promo_btn_text: "Book a free lesson →",
  promo_btn_link: "/appointment-plus?service=free-lesson",
  bottom_tip: "New to Arabic? Most learners start with MSA 100 or ECA 101.",
  bottom_pricing_link: "/pricing",
  bottom_all_link: "/courses",
};

export interface MegaSettings {
  columns?: 2 | 3 | 4 | 5;
  width?: "container" | "full";
  background?: string; // CSS color / gradient
  border_radius?: "none" | "sm" | "md" | "lg" | "xl" | "full";
  featured?: MegaFeatured;
  courses_mega?: CoursesMegaSettings;
}

export interface MenuItemData {
  id?: number;
  title: string;
  url?: string;
  type?: string;
  linkable_id?: number | null;
  display_type?: DisplayType;
  target?: "_self" | "_blank";
  icon?: string;
  image?: string;
  description?: string;
  badge?: string;
  css_class?: string;
  is_heading?: boolean;
  is_active?: boolean;
  is_broken?: boolean;
  order?: number;
  settings?: MegaSettings;
  children?: MenuItemData[];
}

export interface MenuItemNode extends MenuItemData {
  _k: string;
  order: number;
  children: MenuItemNode[];
}
