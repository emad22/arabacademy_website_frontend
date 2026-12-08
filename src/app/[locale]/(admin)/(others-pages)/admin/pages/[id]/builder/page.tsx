import React from "react";
import Link from "next/link";
import { BuilderPageClient } from "@/builder/editor/BuilderPageClient";

interface Props {
  params: Promise<{ id: string; locale: string }>;
}

export default async function BuilderPage({ params }: Props) {
  const { id } = await params;
  const isV4Enabled = process.env.NEXT_PUBLIC_BUILDER_V4 === "true";

  if (!isV4Enabled) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
          <h1 className="text-xl font-bold text-gray-900 mb-2">Builder V4 Feature Flag Disabled</h1>
          <p className="text-sm text-gray-600 mb-6">
            The new Page Builder V4 is currently disabled. Set <code className="bg-gray-100 px-2 py-0.5 rounded text-brand-600 font-mono">NEXT_PUBLIC_BUILDER_V4=true</code> in your environment to activate it.
          </p>
          <Link
            href="/admin/pages"
            className="inline-flex items-center px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl text-sm transition-colors"
          >
            ← Back to Pages List
          </Link>
        </div>
      </div>
    );
  }

  const pageId = parseInt(id, 10);
  if (isNaN(pageId)) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
          <h1 className="text-xl font-bold text-red-600 mb-2">Invalid Page ID</h1>
          <p className="text-sm text-gray-600 mb-6">The requested page ID is invalid.</p>
          <Link
            href="/admin/pages"
            className="inline-flex items-center px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl text-sm transition-colors"
          >
            ← Back to Pages List
          </Link>
        </div>
      </div>
    );
  }

  return <BuilderPageClient pageId={pageId} />;
}
