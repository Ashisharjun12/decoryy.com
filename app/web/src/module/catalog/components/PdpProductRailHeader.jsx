import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Light yellow chip + black label — semi-rounded (not pill). */
export const VIEW_ALL_LINK_CLASS =
  "inline-flex shrink-0 items-center gap-0.5 self-center whitespace-nowrap rounded-md border border-primary/35 bg-primary/25 px-3 py-1.5 text-xs font-semibold text-neutral-900 shadow-none transition-colors hover:bg-primary/40 sm:px-3.5 sm:py-2 sm:text-sm";

export function PdpProductRailHeader({
  title,
  subtitle,
  viewAllHref,
  viewAllLabel = "View all",
  className,
}) {
  return (
    <div className={cn("mb-3 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0 flex-1">
        <h2 className="font-heading text-base font-bold tracking-tight text-foreground sm:text-lg">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            {subtitle}
          </p>
        ) : null}
      </div>
      {viewAllHref ? (
        <Link to={viewAllHref} className={VIEW_ALL_LINK_CLASS}>
          {viewAllLabel} →
        </Link>
      ) : null}
    </div>
  );
}
