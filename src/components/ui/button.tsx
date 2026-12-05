import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#0B1F3B] text-white hover:bg-[#132F57] shadow-xs",
        gold: "bg-[#B08D57] text-white hover:bg-[#9C7B48] shadow-xs",
        outline:
          "border border-[#DCD6CC] bg-white text-[#2F2F2F] hover:bg-[#F8F5EF] hover:border-[#C9C1B4]",
        secondary: "bg-[#F4EFE6] text-[#0B1F3B] hover:bg-[#EAE2D3]",
        ghost: "text-[#2F2F2F] hover:bg-[#F4EFE6]",
        destructive: "bg-[#C62828] text-white hover:bg-[#A81F1F] shadow-xs",
        link: "text-[#0B1F3B] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...(!asChild ? { type } : {})}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
