import { useEffect, useEffectEvent, useRef } from "react";
import { OlaMaps } from "olamaps-web-sdk";
import { buildOlaMapInitOptions } from "@/module/geo/lib/ola-map-auth";

export function OlaPinMap({
  center,
  zoom,
  mapKey,
  sdkConfig,
  onCenterChange,
  onMoveStart,
  onError,
  emitInitial = true,
  liveCenterChange = false,
  className = "size-full",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const reportMove = useEffectEvent(() => onMoveStart?.());
  const reportCenter = useEffectEvent((point) => onCenterChange?.(point));
  const reportError = useEffectEvent((error) => onError?.(error));
  const getView = useEffectEvent(() => ({ center: [center.lng, center.lat], zoom }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !sdkConfig?.styleUrl) return undefined;

    let disposed = false;
    let moveFrame = null;
    async function initMap() {
      const olaMaps = new OlaMaps({
        apiKey: sdkConfig.apiKey || "",
        accessToken: sdkConfig.accessToken || "",
      });
      const map = await olaMaps.init({
        style: sdkConfig.styleUrl,
        container: el,
        ...getView(),
        ...buildOlaMapInitOptions(sdkConfig),
      });
      if (disposed) {
        map?.remove?.();
        return;
      }
      mapRef.current = map;
      map.jumpTo(getView());
      const emitCenter = () => {
        if (disposed) return;
        const c = map.getCenter();
        reportCenter({ lat: c.lat, lng: c.lng });
      };
      const emitCenterThrottled = () => {
        if (moveFrame != null) return;
        moveFrame = requestAnimationFrame(() => {
          moveFrame = null;
          emitCenter();
        });
      };
      map.on("movestart", reportMove);
      map.on("moveend", emitCenter);
      if (liveCenterChange) {
        map.on("move", emitCenterThrottled);
      }
      if (emitInitial) emitCenter();
    }
    void initMap().catch((error) => {
      if (!disposed) reportError(error);
    });

    return () => {
      disposed = true;
      if (moveFrame != null) cancelAnimationFrame(moveFrame);
      mapRef.current?.remove?.();
      mapRef.current = null;
    };
  }, [mapKey, sdkConfig, liveCenterChange, emitInitial]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.jumpTo({ center: [center.lng, center.lat], zoom });
  }, [center, zoom]);

  return <div ref={containerRef} className={className} />;
}
