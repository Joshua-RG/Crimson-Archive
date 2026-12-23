import type { SVGAttributes } from "react";

import { cn } from "@/lib/utils";

export interface BrushDividerProps extends SVGAttributes<SVGSVGElement> {
  weight?: "thin" | "default";
}

export function BrushDivider({ weight = "default", className, ...props }: BrushDividerProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 14"
      preserveAspectRatio="none"
      className={cn("block w-full text-crimson", weight === "thin" ? "h-2" : "h-3", className)}
      {...props}
    >
      <path
        fill="currentColor"
        d="M0,7.5 C32,4.2 88,3.6 165,4.1 C275,4.8 395,3.4 510,4.2 C612,4.9 690,3.8 748,5.1 C764,5.4 776,4.2 786,5.8 C773,8.1 756,7.4 742,8.9 C686,10.1 605,9.4 504,9.9 C390,10.4 268,9.6 158,10.2 C84,10.6 34,9.9 6,8.8 Z"
      />
      <path
        fill="currentColor"
        opacity="0.55"
        d="M754,2.8 L774,2.2 L768,4.1 Z M778,7.9 L797,6.7 L788,9.2 Z M736,10.4 L758,10.0 L748,11.6 Z"
      />
    </svg>
  );
}
