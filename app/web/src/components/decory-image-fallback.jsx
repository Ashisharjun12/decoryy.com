import { useState } from "react";
import { cn } from "@/lib/utils";
import { useSiteShell } from "@/module/site/hooks/use-site-shell.jsx";

export function DecoryImageFallback({ className }) {
  const { brand } = useSiteShell();
  const name = brand.companyName || "Decorbuddys";

  return (
    <span
      className={cn(
        "flex size-full items-center justify-center bg-muted px-2 text-muted-foreground",
        className,
      )}
      role="img"
      aria-label={name}
    >
      <span
        className="max-w-[92%] truncate text-center text-[10px] font-semibold tracking-tight text-foreground/80 sm:text-xs"
      >
        {name}
      </span>
    </span>
  );
}

/** Product/banner thumbnail with Decorbuddys fallback when src is missing or fails to load. */
export function DecoryCoverImage({
  src,
  alt = "",
  className,
  fallbackClassName,
  loading,
}) {
  const [broken, setBroken] = useState(false);

  if (!src || broken) {
    return (
      <DecoryImageFallback className={cn(className, fallbackClassName)} />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => setBroken(true)}
    />
  );
}
