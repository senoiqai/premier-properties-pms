import type { Metadata } from "next";
import { Toaster } from "sonner";
import { AuthProvider } from "@/hooks/use-auth";
import { BranchProvider } from "@/hooks/use-branch";
import "./globals.css";

export const metadata: Metadata = {
  title: "Premier Properties — Property Management System",
  description:
    "Premier Properties SaaS platform for residential, HMO, and council property management.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F4EFE6] text-[#2F2F2F] flex flex-col">
        <AuthProvider>
          <BranchProvider>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  border: "1px solid #E5E0D8",
                  background: "#FFFFFF",
                  color: "#2F2F2F",
                },
              }}
            />
          </BranchProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
