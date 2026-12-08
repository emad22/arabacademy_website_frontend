export interface SeoAnalysisInput {
  title: string;
  description: string;
  keywords: string;
  ogImage: string;
}

export interface SeoCheckItem {
  key: string;
  label: string;
  status: "pass" | "warn" | "fail";
  points: number;
  maxPoints: number;
}

export interface SeoAnalysisResult {
  score: number;
  grade: "excellent" | "good" | "poor";
  checks: SeoCheckItem[];
}

export function analyzeSeo(input: SeoAnalysisInput): SeoAnalysisResult {
  const titleLen = input.title.trim().length;
  const descLen = input.description.trim().length;
  const keywordsList = input.keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const hasOgImage = Boolean(input.ogImage.trim());

  const checks: SeoCheckItem[] = [];

  // 1. Title (30 pts)
  if (titleLen === 0) {
    checks.push({ key: "title", label: "Meta Title missing (aim for 30–60 chars)", status: "fail", points: 0, maxPoints: 30 });
  } else if (titleLen >= 30 && titleLen <= 60) {
    checks.push({ key: "title", label: `Meta Title length is optimal (${titleLen}/60)`, status: "pass", points: 30, maxPoints: 30 });
  } else {
    checks.push({ key: "title", label: `Meta Title is ${titleLen} chars (recommended 30–60)`, status: "warn", points: 15, maxPoints: 30 });
  }

  // 2. Description (30 pts)
  if (descLen === 0) {
    checks.push({ key: "desc", label: "Meta Description missing (aim for 110–160 chars)", status: "fail", points: 0, maxPoints: 30 });
  } else if (descLen >= 110 && descLen <= 160) {
    checks.push({ key: "desc", label: `Meta Description length is optimal (${descLen}/160)`, status: "pass", points: 30, maxPoints: 30 });
  } else {
    checks.push({ key: "desc", label: `Meta Description is ${descLen} chars (recommended 110–160)`, status: "warn", points: 15, maxPoints: 30 });
  }

  // 3. Keywords (20 pts)
  if (keywordsList.length === 0) {
    checks.push({ key: "keywords", label: "Add target Meta Keywords (3+ comma-separated)", status: "fail", points: 0, maxPoints: 20 });
  } else if (keywordsList.length >= 3) {
    checks.push({ key: "keywords", label: `${keywordsList.length} Meta Keywords configured`, status: "pass", points: 20, maxPoints: 20 });
  } else {
    checks.push({ key: "keywords", label: `Only ${keywordsList.length} keyword(s) — add at least 3`, status: "warn", points: 10, maxPoints: 20 });
  }

  // 4. OG Image (20 pts)
  if (hasOgImage) {
    checks.push({ key: "og", label: "Social Share Image (OG Image) set", status: "pass", points: 20, maxPoints: 20 });
  } else {
    checks.push({ key: "og", label: "Add a Social Share Image (1200×630 recommended)", status: "fail", points: 0, maxPoints: 20 });
  }

  const score = checks.reduce((sum, c) => sum + c.points, 0);
  const grade = score >= 80 ? "excellent" : score >= 50 ? "good" : "poor";
  return { score, grade, checks };
}
