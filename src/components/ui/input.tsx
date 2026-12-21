import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        suppressHydrationWarning
        className={cn(
          "flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 py-2 text-sm text-[#2F2F2F] placeholder:text-[#8A8F98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3B]/20 focus-visible:border-[#0B1F3B] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
