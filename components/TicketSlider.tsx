"use client";

import { useLayoutEffect, useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from "framer-motion";
import ActivityCard from "@/components/ActivityCard";
import type { FeaturedEvent } from "@/lib/events";

const SPEED = 32;

export default function TicketSlider({
  events,
  reverse = false,
}: {
  events: FeaturedEvent[];
  reverse?: boolean;
}) {
  const x = useMotionValue(0);
  const trackRef = useRef<HTMLUListElement>(null);
  const paused = useRef(false);
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (!reverse || !trackRef.current) return;
    x.set(-trackRef.current.scrollWidth / 2);
  }, [reverse, x, events]);

  useAnimationFrame((_, delta) => {
    if (reduceMotion || paused.current) return;
    const loopWidth = (trackRef.current?.scrollWidth ?? 0) / 2;
    if (!loopWidth) return;

    const offset = SPEED * (delta / 1000);
    let next = x.get() + (reverse ? offset : -offset);

    if (next <= -loopWidth) next += loopWidth;
    if (next > 0) next -= loopWidth;

    x.set(next);
  });

  return (
    <div
      className="overflow-hidden motion-reduce:overflow-x-auto"
      onMouseEnter={() => {
        paused.current = true;
      }}
      onMouseLeave={() => {
        paused.current = false;
      }}
    >
      <motion.ul ref={trackRef} style={{ x }} className="flex w-max gap-element will-change-transform">
        {events.map((event) => (
          <li key={event.id} className="w-72 shrink-0">
            <ActivityCard activity={event} />
          </li>
        ))}
        {events.map((event) => (
          <li key={`loop-${event.id}`} className="w-72 shrink-0" aria-hidden>
            <ActivityCard activity={event} tabIndex={-1} />
          </li>
        ))}
      </motion.ul>
    </div>
  );
}
