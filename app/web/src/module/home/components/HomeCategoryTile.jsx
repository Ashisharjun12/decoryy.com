import { useState } from "react";
import { Link } from "react-router-dom";
import { categoryPath } from "@/lib/catalog-path";
import { resolveCategoryIcon } from "@/lib/category-icons";
import { categoryImageUrl } from "@/module/home/lib/home-catalog";
import { cn } from "@/lib/utils";
import { DecoryImageFallback } from "@/components/decory-image-fallback";

export function HomeCategoryTile({
  category,
  parent,
  onDrill,
  onNavigate,
  className,
  navigation = "drill",
  compact = false,
  squareImage = false,
  active = false,
}) {
  const [broken, setBroken] = useState(false);
  const hasChildren = category.children?.length > 0;
  const { Icon, iconBg } = resolveCategoryIcon({
    iconKey: category.iconKey,
    iconTone: category.iconTone,
    slug: category.slug,
  });
  const imageUrl = categoryImageUrl(category);
  const label = category.name;

  const cardRadius = squareImage ? "rounded-xl" : compact ? "rounded-xl" : "rounded-2xl";
  const imageRadius = squareImage ? "rounded-lg" : compact ? "rounded-lg" : "rounded-xl";

  const shellClass = cn(
    "group flex h-full w-full min-w-0 flex-col bg-card p-2 text-left",
    cardRadius,
    "border shadow-sm shadow-black/[0.06] ring-1 ring-black/[0.04] transition-[box-shadow,transform] duration-200",
    "hover:shadow-md hover:shadow-black/10",
    active ? "border-2 border-primary shadow-md ring-primary/20" : "border-border/80",
    className,
  );

  const cardBody = (
    <>
      <span
        className={cn(
          "relative flex aspect-square w-full items-center justify-center overflow-hidden bg-muted/25",
          imageRadius,
          !imageUrl && !broken && iconBg,
        )}
      >
        {imageUrl && !broken ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover object-center transition-transform duration-200 group-hover:scale-[1.03]"
            onError={() => setBroken(true)}
          />
        ) : imageUrl && broken ? (
          <DecoryImageFallback className={imageRadius} />
        ) : (
          <Icon
            className={compact ? "size-7 sm:size-8" : "size-9 sm:size-10"}
            strokeWidth={1.75}
          />
        )}
      </span>
      <span
        className={cn(
          "line-clamp-2 min-h-[2.75em] w-full break-words px-0.5 pt-2 pb-0.5 text-center font-semibold leading-snug text-foreground",
          compact ? "text-[10px] sm:text-[11px]" : "text-[11px] sm:text-xs",
        )}
      >
        {label}
      </span>
    </>
  );

  if (hasChildren && navigation === "drill") {
    return (
      <button type="button" onClick={() => onDrill?.(category)} className={shellClass}>
        {cardBody}
      </button>
    );
  }

  if (hasChildren && navigation === "link") {
    const href = categoryPath(category);
    return (
      <Link to={href} className={shellClass} onClick={() => onNavigate?.()}>
        {cardBody}
      </Link>
    );
  }

  const href = parent ? categoryPath(parent, category) : categoryPath(category);

  return (
    <Link to={href} className={shellClass} onClick={() => onNavigate?.()}>
      {cardBody}
    </Link>
  );
}
