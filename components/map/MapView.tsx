"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import type { OptimizeResult, Stop } from "@/lib/types";

const stopIcon = L.icon({
  iconUrl: "/leaflet/marker-icon.png",
  iconRetinaUrl: "/leaflet/marker-icon-2x.png",
  shadowUrl: "/leaflet/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const numberedIconCache = new Map<string, L.DivIcon>();

function getNumberedIcon(order: number, stale: boolean): L.DivIcon {
  const key = `${order}:${stale}`;
  const cached = numberedIconCache.get(key);
  if (cached) return cached;

  const bgClass = stale ? "bg-muted" : "bg-route";
  const icon = L.divIcon({
    className: "",
    html: `<div class="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white ${bgClass} text-xs font-bold text-white shadow-md">${order}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
  numberedIconCache.set(key, icon);
  return icon;
}

const DEFAULT_CENTER: [number, number] = [20, 0];
const DEFAULT_ZOOM = 2;

function FitBoundsOnStopsChange({ stops }: { stops: Stop[] }) {
  const map = useMap();

  useEffect(() => {
    if (stops.length === 0) return;
    if (stops.length === 1) {
      map.setView([stops[0].lat, stops[0].lng], 13);
      return;
    }
    const bounds = L.latLngBounds(stops.map((stop) => [stop.lat, stop.lng]));
    map.fitBounds(bounds, { padding: [48, 48] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops.map((s) => `${s.id}:${s.lat}:${s.lng}`).join(",")]);

  return null;
}

interface MapViewProps {
  stops: Stop[];
  route: OptimizeResult | null;
  routeStale: boolean;
  onMoveStop: (id: string, lat: number, lng: number) => void;
  onRemoveStop: (id: string) => void;
}

export default function MapView({
  stops,
  route,
  routeStale,
  onMoveStop,
  onRemoveStop,
}: MapViewProps) {
  const orderById = useMemo(() => {
    if (!route) return null;
    const map = new Map<string, number>();
    route.order.forEach((id, index) => map.set(id, index + 1));
    return map;
  }, [route]);

  const polylinePositions = useMemo<[number, number][]>(() => {
    if (!route) return [];
    return route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
  }, [route]);

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      className="h-full w-full"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBoundsOnStopsChange stops={stops} />

      {route && (
        <Polyline
          positions={polylinePositions}
          pathOptions={{
            color: routeStale ? "var(--color-muted)" : "var(--color-route)",
            weight: 5,
            opacity: routeStale ? 0.45 : 0.85,
          }}
        />
      )}

      {stops.map((stop) => {
        const order = orderById?.get(stop.id);
        const icon = order ? getNumberedIcon(order, routeStale) : stopIcon;
        return (
          <Marker
            key={stop.id}
            position={[stop.lat, stop.lng]}
            icon={icon}
            draggable
            eventHandlers={{
              dragend: (event) => {
                const { lat, lng } = (event.target as L.Marker).getLatLng();
                onMoveStop(stop.id, lat, lng);
              },
            }}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-medium text-foreground">{stop.label}</p>
                <button
                  type="button"
                  onClick={() => onRemoveStop(stop.id)}
                  className="mt-1 cursor-pointer text-xs font-medium text-error hover:underline"
                >
                  Remove stop
                </button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
