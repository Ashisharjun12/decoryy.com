import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarIcon, ChevronRightIcon, TimerIcon } from "lucide-react";
import { MapsPinIcon } from "@/components/maps-pin-icon";
import { cn } from "@/lib/utils";
import {
  formatLocationLabel,
  isBackendCityId,
  useLocationStore,
} from "@/store/location.store";

const LOCATION_PLACEHOLDER_PHRASES = [
  "Check availability at your pincode",
  "Search city",
  "Enter pincode",
  "Search your area",
];

function hasServiceLocation(city, pincode) {
  return Boolean(pincode?.code) || (city?.id && isBackendCityId(city.id));
}

function LocationTypewriterPlaceholder({ className }) {
  const phrases = useMemo(() => LOCATION_PLACEHOLDER_PHRASES, []);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const phrase = phrases[phraseIndex % phrases.length];
    const doneTyping = !deleting && text.length === phrase.length;
    const doneDeleting = deleting && text.length === 0;

    let delay = deleting ? 45 : 70;
    if (doneTyping) delay = 1800;
    if (doneDeleting) delay = 320;

    const timer = window.setTimeout(() => {
      if (doneDeleting) {
        setDeleting(false);
        setPhraseIndex((i) => i + 1);
        return;
      }
      if (doneTyping) {
        setDeleting(true);
        return;
      }
      if (deleting) {
        setText(phrase.slice(0, text.length - 1));
      } else {
        setText(phrase.slice(0, text.length + 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [text, deleting, phraseIndex, phrases]);

  return (
    <span
      className={cn(
        "min-w-0 flex-1 truncate text-left text-[13px] font-medium text-foreground/55 sm:text-sm",
        className,
      )}
    >
      <span aria-hidden>{text}</span>
      <span
        className="ml-px inline-block h-[1em] w-px translate-y-px animate-pulse bg-muted-foreground/80"
        aria-hidden
      />
      <span className="sr-only">{phrases.join(", ")}</span>
    </span>
  );
}

const promoActionClass =
  "inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-md border text-sm font-semibold transition-colors active:scale-[0.99]";

export function HomeMobileInstantPromo({ brand }) {
  const navigate = useNavigate();
  const city = useLocationStore((s) => s.city);
  const pincode = useLocationStore((s) => s.pincode);
  const source = useLocationStore((s) => s.source);
  const setPickerOpen = useLocationStore((s) => s.setPickerOpen);

  const headline1 = brand.mobileInstantPromoHeadline1?.trim() || "Need decoration";
  const headline2 = brand.mobileInstantPromoHeadline2?.trim() || "in 60 minutes?";
  const mascotUrl = brand.mobileInstantPromoMascotUrl;

  const locationLabel = formatLocationLabel(city, pincode, source);
  const locationPlaceholder = !hasServiceLocation(city, pincode);

  function goDecorations(instant) {
    if (!hasServiceLocation(city, pincode)) {
      setPickerOpen(true);
      return;
    }
    navigate(instant ? "/decorations?instant=1" : "/decorations");
  }

  return (
    <div
      className={cn("bg-[#FFF6E8] px-4 pt-4 pb-5", "rounded-b-[1.75rem]")}
      aria-label="Instant decoration promo"
    >
      <div className="relative flex gap-3 pr-1">
        <div className="min-w-0 flex-1 pb-1">
          <p className="font-heading text-[1.35rem] font-bold leading-tight tracking-tight text-foreground">
            {headline1}
          </p>
          <p className="font-heading text-[1.35rem] font-bold leading-tight tracking-tight text-orange-500">
            {headline2}
          </p>
        </div>
        {mascotUrl ? (
          <div
            className="flex h-[3.25rem] w-[3.25rem] shrink-0 items-center justify-center overflow-hidden rounded-md bg-black"
            aria-hidden
          >
            <img src={mascotUrl} alt="" className="size-full object-contain p-1" />
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          className={cn(
            promoActionClass,
            "border-transparent bg-neutral-950 text-white hover:bg-neutral-900",
          )}
          onClick={() => goDecorations(true)}
        >
          <TimerIcon className="size-4 text-orange-400" aria-hidden />
          Book instant
        </button>
        <button
          type="button"
          className={cn(
            promoActionClass,
            "border-border/80 bg-white text-foreground hover:bg-neutral-50",
          )}
          onClick={() => goDecorations(false)}
        >
          <CalendarIcon className="size-4 text-muted-foreground" aria-hidden />
          Schedule later
        </button>
      </div>

      <button
        type="button"
        className="mt-3 flex w-full items-center gap-2.5 rounded-md border border-border/30 bg-white px-3 py-2.5 text-left shadow-sm"
        onClick={() => setPickerOpen(true)}
        aria-label={
          locationPlaceholder
            ? "Set decoration location"
            : `Change location, current ${locationLabel}`
        }
      >
        <MapsPinIcon size={18} className="size-[18px] shrink-0 text-orange-500" />
        <LocationTypewriterPlaceholder />
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
    </div>
  );
}
