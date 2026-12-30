import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn("min-h-11 w-full min-w-0 rounded-md border bg-transparent aria-invalid:border-red-600 px-3 py-2 focus-visible:outline-2 disabled:opacity-50", className)} {...props} />;
}
