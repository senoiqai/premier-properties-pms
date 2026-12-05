import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F4EFE6] px-4 text-center">
      <div className="max-w-md rounded-2xl border border-[#E5E0D8] bg-white p-8 shadow-sm">
        <div className="flex justify-center">
          <BrandLogo variant="dark" showWordmark />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-[#B08D57]">
          404 — Page Not Found
        </p>
        <h1 className="mt-2 text-xl font-bold text-[#0B1F3B]">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-[#8A8F98]">
          The requested route does not exist in the Premier Properties workspace.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/properties">View Properties</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
