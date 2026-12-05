import React from "react";
import { Card } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-[#E9E2D6]" />
      <Card>
        <LoadingSkeleton rows={7} />
      </Card>
    </div>
  );
}
