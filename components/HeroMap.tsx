"use client";

import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { HeroPoint } from "@/lib/hero";

type HeroMapProps = {
  origin: HeroPoint;
  destination: HeroPoint;
};

type LatLng = [number, number];

async function fetchRoute(
  from: HeroPoint,
  to: HeroPoint,
  signal: AbortSignal,
): Promise<LatLng[]> {
  const fallback: LatLng[] = [
    [from.lat, from.lng],
    [to.lat, to.lng],
  ];

  try {
    const url = `https://routing.openstreetmap.de/routed-foot/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const response = await fetch(url, { signal });
    if (!response.ok) return fallback;
    const data: { routes?: { geometry?: { coordinates?: [number, number][] } }[] } =
      await response.json();
    const coordinates = data.routes?.[0]?.geometry?.coordinates;
    if (!coordinates?.length) return fallback;
    return coordinates.map(([lng, lat]) => [lat, lng]);
  } catch {
    return fallback;
  }
}

function FitRoute({ positions }: { positions: LatLng[] }) {
  const map = useMap();

  useEffect(() => {
    const fit = () => {
      map.invalidateSize();
      if (positions.length < 2) return;
      map.fitBounds(positions, {
        padding: [16, 16],
        maxZoom: 17,
        animate: true,
        duration: 1.1,
      });
    };

    fit();
    const container = map.getContainer();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    return () => observer.disconnect();
  }, [map, positions]);

  return null;
}

const glow = {
  color: "#eb4e28",
  weight: 0,
  fillColor: "#eb4e28",
  fillOpacity: 0.22,
};

const dot = {
  color: "#ffffff",
  weight: 3,
  fillColor: "#eb4e28",
  fillOpacity: 1,
};

export default function HeroMap({ origin, destination }: HeroMapProps) {
  const [route, setRoute] = useState<LatLng[]>([
    [origin.lat, origin.lng],
    [destination.lat, destination.lng],
  ]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchRoute(origin, destination, controller.signal).then((positions) => {
      if (!controller.signal.aborted) setRoute(positions);
    });
    return () => controller.abort();
  }, [origin, destination]);

  return (
    <MapContainer
      center={[origin.lat, origin.lng]}
      zoom={16}
      zoomControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
      className="size-full bg-background [&_.leaflet-container]:size-full [&_.leaflet-control-attribution]:bg-transparent"
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors, Tiles style by Humanitarian OpenStreetMap Team hosted by OpenStreetMap France"
        url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
      />
      <Polyline
        positions={route}
        pathOptions={{ color: "#3b120c", weight: 8, opacity: 0.7, lineCap: "round", lineJoin: "round" }}
      />
      <Polyline
        positions={route}
        pathOptions={{ color: "#eb4e28", weight: 4, opacity: 1, lineCap: "round", lineJoin: "round" }}
      />
      <CircleMarker center={[origin.lat, origin.lng]} radius={18} pathOptions={glow} />
      <CircleMarker center={[origin.lat, origin.lng]} radius={9} pathOptions={dot} />
      <CircleMarker center={[destination.lat, destination.lng]} radius={18} pathOptions={glow} />
      <CircleMarker center={[destination.lat, destination.lng]} radius={9} pathOptions={dot} />
      <FitRoute positions={route} />
    </MapContainer>
  );
}
