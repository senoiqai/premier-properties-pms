import React from "react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F4F5] px-4 py-10">
      {children}
    </div>
  );
}
