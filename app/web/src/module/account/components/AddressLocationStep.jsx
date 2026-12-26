import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, LocateFixed, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getDeviceCoords } from "@/lib/geolocation";
import { getMapPinIconUrl, useMapsSdkConfig } from "@/lib/ola-maps-env";
import { reverseGeocodeLocation } from "@/lib/reverse-geocode";
import { OlaPinMap } from "@/module/geo/components/OlaPinMap";
import { PlacesAddressAutocomplete } from "@/module/geo/components/PlacesAddressAutocomplete";
import { INDIA_CENTER, isInsideIndiaBounds } from "@/module/geo/lib/india-map";

function samePoint(point, lat, lng) {
  return point && Math.abs(point.latitude - lat) < 1e-7 && Math.abs(point.longitude - lng) < 1e-7;
}

export function AddressLocationStep({ initial, cityName, onConfirm }) {
  const { config, loading, error } = useMapsSdkConfig();
  const [mapFailed, setMapFailed] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);
  const [point, setPoint] = useState(
    isInsideIndiaBounds(initial.latitude, initial.longitude) ? initial : null,
  );
  // Only search and GPS move the camera. Dragging must preserve the user's zoom.
  const [center, setCenter] = useState(
    point ? { lat: point.latitude, lng: point.longitude } : INDIA_CENTER,
  );
  const [moving, setMoving] = useState(false);
  const [search, setSearch] = useState("");
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  const { latitude, longitude } = point ?? {};
  const inside = isInsideIndiaBounds(latitude, longitude);
  const lookup = useQuery({
    queryKey: ["address-location", latitude, longitude],
    queryFn: () => reverseGeocodeLocation(latitude, longitude),
    enabled: inside && !moving && !(point.address && point.pincode),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const address = point?.address || lookup.data?.address || "";
  const pincode = String(point?.pincode || lookup.data?.pincode || address.match(/\b[1-9]\d{5}\b/)?.[0] || "")
    .replace(/\D/g, "").slice(0, 6);
  const busy = moving || locating || lookup.isFetching;
  const unavailable = error || mapFailed || (!loading && !config?.styleUrl);

  function selectLocation(location) {
    if (!isInsideIndiaBounds(location.latitude, location.longitude)) {
      setMessage("Choose a location in India.");
      return;
    }
    setSearch("");
    setMessage("");
    setPoint(location);
    setCenter({ lat: location.latitude, lng: location.longitude });
  }

  async function locate() {
    setLocating(true);
    setMessage("");
    try {
      selectLocation(await getDeviceCoords({ enableHighAccuracy: true }));
    } catch {
      setMessage("Couldn’t get your location. Search for a place or move the map.");
    } finally {
      setLocating(false);
    }
  }

  function handleMoveEnd({ lat, lng }) {
    setMoving(false);
    setPoint((previous) => {
      if (samePoint(previous, lat, lng)) return previous;
      if (!previous && Math.abs(lat - INDIA_CENTER.lat) < 1e-7 && Math.abs(lng - INDIA_CENTER.lng) < 1e-7) return null;
      return { latitude: lat, longitude: lng };
    });
  }

  return (
    <>
      <div className="min-h-0 overflow-y-auto px-5 pb-3">
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-3 left-3 z-10 size-4 text-muted-foreground" />
          <label htmlFor="location-search" className="sr-only">Search for a delivery location</label>
          <PlacesAddressAutocomplete
            id="location-search"
            className="h-10 rounded-xl px-9"
            placeholder={cityName ? "Search in " + cityName : "Search area, building or street"}
            value={search}
            disabled={locating}
            onChange={(value) => {
              setMessage("");
              setSearch(value);
            }}
            locationBias={inside ? point : null}
            onPlaceResolved={selectLocation}
          />
        </div>
        <div className="relative isolate h-[clamp(210px,39dvh,350px)] overflow-hidden rounded-xl border bg-muted">
          {unavailable ? (
            <p className="flex h-full items-center justify-center px-6 pb-10 text-center text-muted-foreground">
              Map unavailable. Search for your building or use your current location.
            </p>
          ) : loading ? (
            <div className="grid h-full place-items-center"><Spinner /></div>
          ) : (
            <>
              <OlaPinMap
                className="isolate size-full"
                sdkConfig={config}
                center={center}
                zoom={center === INDIA_CENTER ? 4 : 17}
                emitInitial={false}
                onMoveStart={() => {
                  setMoving(true);
                  setMessage("");
                  setSearch("");
                }}
                onCenterChange={handleMoveEnd}
                onError={() => setMapFailed(true)}
              />
              <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
                {iconFailed ? (
                  <MapPin className="size-10 -translate-y-1/2 fill-primary text-white drop-shadow-md" />
                ) : (
                  <img src={getMapPinIconUrl()} alt="" onError={() => setIconFailed(true)}
                    className="size-11 -translate-y-1/2 object-contain drop-shadow-md" />
                )}
              </div>
            </>
          )}
          <Button type="button" variant="outline" size="sm" onClick={locate} disabled={locating}
            className="absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-background shadow-md dark:bg-background">
            {locating ? <Spinner /> : <LocateFixed />} Current location
          </Button>
        </div>
        <div role="status" className="mt-4 flex min-h-14 gap-2.5">
          <MapPin className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <p className="font-medium">
              {locating ? "Getting your location…" : busy ? "Finding address…"
                : !point ? "Choose your location" : !inside ? "Choose a location in India"
                : address || "Location selected"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {message || (search.trim() ? "Select a search result or clear your search."
                : busy ? "" : !inside ? "Use search, GPS or the map to set your pin."
                : !address || !pincode ? "Fill in any missing details on the next screen."
                : [lookup.data?.cityName, pincode].filter(Boolean).join(" · "))}
            </p>
          </div>
        </div>
      </div>
      <div className="shrink-0 border-t p-4">
        <Button type="button" size="lg" className="w-full"
          disabled={!inside || busy || Boolean(search.trim())}
          onClick={() => onConfirm({ latitude, longitude, address, pincode })}>
          Confirm location <ArrowRight />
        </Button>
      </div>
    </>
  );
}
