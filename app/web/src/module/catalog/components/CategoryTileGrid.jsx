import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { VIEW_ALL_LINK_CLASS } from "@/module/catalog/components/PdpProductRailHeader";
import { HomeCategoryTile } from "@/module/home/components/HomeCategoryTile";

export const CATEGORY_TILE_COLS = 5;
/** Mobile home grid: 3 columns × 2 rows per horizontal page. */
export const HOME_MOBILE_CATEGORY_COLS = 3;
export const HOME_MOBILE_CATEGORY_ROWS = 2;
export const HOME_MOBILE_CATEGORY_PAGE_SIZE =
  HOME_MOBILE_CATEGORY_COLS * HOME_MOBILE_CATEGORY_ROWS;
/** View-all threshold on non-scroll layouts. */
export const HOME_CATEGORY_PREVIEW_COUNT = HOME_MOBILE_CATEGORY_PAGE_SIZE;
export const HOME_CATEGORY_DESKTOP_VISIBLE = HOME_MOBILE_CATEGORY_PAGE_SIZE;
export const CATEGORY_TILE_INITIAL_COUNT = CATEGORY_TILE_COLS * 2;
export const CATEGORY_TILE_EXPAND_STEP = 20;

/** Home row on lg+: 6 tiles per viewport (gap-2.5 → five gaps at 0.625rem). */
export const homeCategoryTileWidthClass = cn(
  "min-w-0 shrink-0 snap-start",
  "lg:flex-[0_0_calc((100%-3.125rem)/6)] lg:max-w-[calc((100%-3.125rem)/6)]",
);

export const categoryRowClassHome =
  "flex w-full min-w-0 gap-2.5 overflow-x-auto overscroll-x-contain pb-2.5 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] sm:snap-none [&::-webkit-scrollbar]:hidden";

const homeMobilePagedRowClass =
  "flex w-full min-w-0 gap-3 overflow-x-auto overscroll-x-contain pb-2.5 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden";

const homeMobilePageClass =
  "grid w-full min-w-full shrink-0 snap-start grid-cols-3 items-start gap-x-2.5 gap-y-6";

const homeMobileGridClass =
  "grid w-full grid-cols-3 items-start gap-x-2.5 gap-y-6 lg:hidden";

const homeMobileTileClass = "min-w-0 w-full self-start";

function chunkCategories(categories, pageSize) {
  if (!categories.length) return [];
  const pages = [];
  for (let i = 0; i < categories.length; i += pageSize) {
    pages.push(categories.slice(i, i + pageSize));
  }
  return pages;
}

/** Category PLP top rail: 5 tiles per viewport (gap-1.5 → four gaps = 1rem). */
export const categoryPlpTopRailTileClass = cn(
  "min-w-0 shrink-0 snap-start",
  "flex-[0_0_calc((100%-1rem)/5)] max-w-[calc((100%-1rem)/5)]",
);

export const categoryPlpTopRailRowClass =
  "flex w-full min-w-0 gap-1.5 overflow-x-auto overscroll-x-contain pb-1 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] md:gap-2.5 sm:snap-none [&::-webkit-scrollbar]:hidden";

export const categoryRowClassCatalog =
  "grid grid-cols-5 gap-2.5 sm:grid-cols-6 sm:gap-3 md:gap-3.5";

export const categoryTileWrapClass = "min-w-0 w-full";

function rowClassForLayout(layout) {
  if (layout === "plp-top") return categoryPlpTopRailRowClass;
  return layout === "home" ? categoryRowClassHome : categoryRowClassCatalog;
}

function wrapClassForLayout(layout) {
  if (layout === "plp-top") return categoryPlpTopRailTileClass;
  if (layout === "home") return homeCategoryTileWidthClass;
  return categoryTileWrapClass;
}

export function CategoryTileGridSkeleton({
  count = CATEGORY_TILE_INITIAL_COUNT,
  layout = "catalog",
}) {
  const skeletonImageClass =
    "aspect-square w-full rounded-2xl bg-muted/30";
  const wrapClass = wrapClassForLayout(layout);

  if (layout === "home") {
    const mobileCount = Math.min(count, HOME_MOBILE_CATEGORY_PAGE_SIZE);
    return (
      <>
        <div className={homeMobileGridClass}>
          {Array.from({ length: mobileCount }).map((_, index) => (
            <div key={index} className="flex min-w-0 w-full flex-col gap-2">
              <Skeleton className={skeletonImageClass} />
              <Skeleton className="mx-auto h-3 w-[85%] rounded-md" />
            </div>
          ))}
        </div>
        <div className={cn(rowClassForLayout(layout), "hidden lg:flex")}>
          {Array.from({ length: count }).map((_, index) => (
            <div
              key={index}
              className={cn("flex min-w-0 flex-col items-center gap-2", wrapClass)}
            >
              <Skeleton className={skeletonImageClass} />
              <Skeleton className="h-3 w-16 rounded-md" />
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className={rowClassForLayout(layout)}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "flex min-w-0 flex-col items-center gap-2",
            wrapClass,
          )}
        >
          <Skeleton className={skeletonImageClass} />
          <Skeleton className="h-3 w-16 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function CategoryTileGrid({
  categories = [],
  parent = null,
  navigation = "drill",
  onDrill,
  loading = false,
  initialVisible = CATEGORY_TILE_INITIAL_COUNT,
  expandStep = CATEGORY_TILE_EXPAND_STEP,
  showExpandButton = true,
  skeletonCount,
  layout = "catalog",
  scrollViewAll = null,
}) {
  const [visibleCount, setVisibleCount] = useState(initialVisible);
  const categoryKey = useMemo(
    () => categories.map((c) => c.id).join(","),
    [categories],
  );

  useEffect(() => {
    setVisibleCount(initialVisible);
  }, [categoryKey, initialVisible]);

  if (loading) {
    return (
      <CategoryTileGridSkeleton
        count={skeletonCount ?? initialVisible}
        layout={layout}
      />
    );
  }

  const isScrollRowLayout = layout === "home" || layout === "plp-top";
  const visible = isScrollRowLayout
    ? categories
    : categories.slice(0, visibleCount);
  const hasMore = showExpandButton && categories.length > visibleCount;
  const rowClass = rowClassForLayout(layout);
  const tileWrapClass = wrapClassForLayout(layout);
  const homeMobilePages =
    layout === "home"
      ? chunkCategories(visible, HOME_MOBILE_CATEGORY_PAGE_SIZE)
      : [];

  const scrollViewAllLink =
    isScrollRowLayout && scrollViewAll?.to ? (
      <Link
        to={scrollViewAll.to}
        className={cn(
          VIEW_ALL_LINK_CLASS,
          "min-h-[5.5rem] w-[4.75rem] shrink-0 snap-end flex-col justify-center py-2 text-center sm:min-h-[6rem] sm:w-[5.25rem]",
        )}
      >
        <span className="leading-tight">{scrollViewAll.label ?? "View all"}</span>
        <span className="text-base leading-none" aria-hidden>→</span>
      </Link>
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      {layout === "home" ? (
        visible.length <= HOME_MOBILE_CATEGORY_PAGE_SIZE ? (
          <div className={homeMobileGridClass}>
            {visible.map((category) => (
              <HomeCategoryTile
                key={category.id}
                category={category}
                parent={parent}
                navigation={navigation}
                onDrill={onDrill}
                className={homeMobileTileClass}
                squareImage
              />
            ))}
          </div>
        ) : (
          <div className={homeMobilePagedRowClass}>
            {homeMobilePages.map((page, pageIndex) => (
              <div key={pageIndex} className={homeMobilePageClass}>
                {page.map((category) => (
                  <HomeCategoryTile
                    key={category.id}
                    category={category}
                    parent={parent}
                    navigation={navigation}
                    onDrill={onDrill}
                    className={homeMobileTileClass}
                    squareImage
                  />
                ))}
              </div>
            ))}
          </div>
        )
      ) : null}
      <div className={cn(rowClass, layout === "home" && "hidden lg:flex")}>
        {visible.map((category) => (
          <HomeCategoryTile
            key={category.id}
            category={category}
            parent={parent}
            navigation={navigation}
            onDrill={onDrill}
            className={tileWrapClass}
          />
        ))}
        {scrollViewAllLink}
      </div>
      {hasMore ? (
        <div className="flex justify-center pt-1">
          <Button
            type="button"
            variant="ghost"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
            onClick={() =>
              setVisibleCount((count) =>
                Math.min(count + expandStep, categories.length),
              )
            }
          >
            View all
          </Button>
        </div>
      ) : null}
    </div>
  );
}
