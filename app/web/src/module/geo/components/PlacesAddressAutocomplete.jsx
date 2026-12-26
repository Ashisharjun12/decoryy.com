import { useEffect, useRef, useState } from "react";
import { MapPin, X } from "lucide-react";
import { autocompletePlaces, getPlaceDetails } from "@/api/maps.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export function PlacesAddressAutocomplete({
  id,
  value,
  onChange,
  onPlaceResolved,
  placeholder,
  disabled,
  className,
  locationBias,
}) {
  const [result, setResult] = useState(null);
  const [resolving, setResolving] = useState(false);
  const sessionRef = useRef(null);
  const request = useRef(null);
  const input = value.trim();
  const active = input.length >= 3 && !disabled;
  const suggestions = result?.input === input ? result.items : null;

  useEffect(() => {
    if (!active) return;
    const current = Symbol();
    request.current = current;
    const timer = window.setTimeout(async () => {
      sessionRef.current ??= crypto.randomUUID?.() ?? String(Date.now());
      try {
        const items = await autocompletePlaces(input, {
          sessionToken: sessionRef.current,
          location: locationBias,
        });
        if (current === request.current) setResult({ input, items });
      } catch {
        if (current === request.current) {
          setResult({ input, items: [], message: "Search unavailable. Try moving the map." });
        }
      }
    }, 300);
    return () => {
      request.current = null;
      window.clearTimeout(timer);
    };
  }, [input, active, locationBias]);

  async function handleSelect(item) {
    const current = Symbol();
    request.current = current;
    setResolving(true);
    try {
      const details = await getPlaceDetails(item.placeId, sessionRef.current);
      if (current !== request.current) return;
      sessionRef.current = null;
      onPlaceResolved({
        address: details.formattedAddress || item.description,
        pincode: details.pincode,
        latitude: details.latitude,
        longitude: details.longitude,
      });
    } catch {
      if (current === request.current) {
        setResult({ input, items: [], message: "Couldn’t locate this place. Try another search." });
      }
    } finally {
      if (current === request.current) setResolving(false);
    }
  }

  return (
    <div className="relative">
      <Input id={id} type="text" autoComplete="off" disabled={disabled}
        value={value} placeholder={placeholder} className={className}
        onChange={(e) => {
          setResolving(false);
          onChange(e.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.stopPropagation();
            onChange("");
          }
        }}
      />
      {value && (
        <Button type="button" size="icon-xs" variant="ghost" aria-label="Clear search"
          className="absolute top-2 right-2" onClick={() => onChange("")}>
          <X />
        </Button>
      )}
      {active && (
        <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-xl border bg-popover py-1 shadow-lg">
          {resolving || !suggestions ? (
            <p role="status" className="flex items-center gap-2 p-3 text-sm"><Spinner /> Searching…</p>
          ) : suggestions.length ? (
            <ul>
              {suggestions.map((item) => (
                <li key={item.placeId}>
                  <button type="button"
                    className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm hover:bg-muted focus-visible:bg-muted"
                    onClick={() => handleSelect(item)}>
                    <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    {item.description}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-3 text-sm text-muted-foreground" role="status">
              {result.message || "No places found. Try another name or street."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
