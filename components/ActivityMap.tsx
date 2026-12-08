"use client";

import { Fragment, useEffect } from "react";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { heroOrigin } from "@/lib/hero";
import type { ActivityMapPoint } from "@/lib/public/activity-map";

type LatLng = [number, number];

function FitPoints({ points }: { points: LatLng[] }) {
  const map = useMap();

  useEffect(() => {
    const fit = () => {
      map.invalidateSize();
      if (points.length === 0) return;
      if (points.length === 1) {
        map.setView(points[0], 14);
        return;
      }
      map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
    };

    fit();
    const container = map.getContainer();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    return () => observer.disconnect();
  }, [map, points]);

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

export default function ActivityMap({ points }: { points: ActivityMapPoint[] }) {
  const positions: LatLng[] = points.map((point) => [point.lat, point.lng]);

  return (
    <MapContainer
      center={[heroOrigin.lat, heroOrigin.lng]}
      zoom={13}
      scrollWheelZoom
      className="activity-map size-full bg-background [&_.leaflet-container]:size-full [&_.leaflet-control-attribution]:bg-transparent [&_.leaflet-popup-content-wrapper]:rounded-2xl [&_.leaflet-popup-content-wrapper]:bg-white [&_.leaflet-popup-content-wrapper]:p-0 [&_.leaflet-popup-content-wrapper]:shadow-none [&_.leaflet-popup-content]:m-0 [&_.leaflet-popup-content]:w-64 [&_.leaflet-popup-content]:font-sans [&_.leaflet-popup-tip]:bg-white [&_a]:text-inherit"
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors, Tiles style by Humanitarian OpenStreetMap Team hosted by OpenStreetMap France"
        url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
      />
      {points.map((point) => (
        <Fragment key={`${point.lat},${point.lng}`}>
          <CircleMarker
            center={[point.lat, point.lng]}
            radius={18}
            pathOptions={glow}
            interactive={false}
          />
          <CircleMarker center={[point.lat, point.lng]} radius={9} pathOptions={dot}>
            <Popup closeButton={false}>
              <ul className="flex flex-col">
                {point.items.map((item) => {
                  const body = (
                    <>
                      <p className="font-heading text-base font-bold tracking-wide">
                        {item.name}
                      </p>
                      {item.date ? (
                        <p className="mt-1 flex items-center gap-1.5 text-sm">
                          <Calendar className="size-3.5 shrink-0" aria-hidden />
                          {item.date}
                        </p>
                      ) : null}
                    </>
                  );

                  return (
                    <li
                      key={`${item.slug ?? item.name}-${item.date ?? ""}`}
                      className="border-t border-black/10 first:border-t-0"
                    >
                      {item.slug ? (
                        <Link href={`/${item.slug}`} className="block px-4 py-3 no-underline">
                          {body}
                        </Link>
                      ) : (
                        <div className="px-4 py-3">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Popup>
          </CircleMarker>
        </Fragment>
      ))}
      <FitPoints points={positions} />
    </MapContainer>
  );
}
