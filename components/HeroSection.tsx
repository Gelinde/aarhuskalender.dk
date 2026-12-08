"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { heroOrigin, type HeroActivity } from "@/lib/hero";

const HeroMap = dynamic(() => import("./HeroMap"), { ssr: false });

export default function HeroSection({ activities }: { activities: HeroActivity[] }) {
  const [selectedId, setSelectedId] = useState(activities[0]?.id ?? "");
  const selected = activities.find((activity) => activity.id === selectedId) ?? activities[0];

  return (
    <section className="relative isolate flex flex-col bg-background">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        <div className="bg-[#ffeca1] px-8 pt-32 pb-32 sm:px-10 lg:grid lg:min-h-dvh lg:place-content-center lg:px-12 lg:py-40">
          <div className="max-w-xl">
            <h1 className="text-5xl leading-[0.95] sm:text-8xl lg:text-4xl xl:text-5xl 2xl:text-6xl">
              ARHUS KALENDER
            </h1>
            <p className="mt-4 max-w-xl text-xl lg:text-2xl">
              Vi samler alle aktiviteter, oplevelser og seværdigheder ét sted, så du nemt kan finde noget at lave i Aarhus og omegn.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/udforsk" className="btn">
                Udforsk
              </Link>
              <Link href="/om-os" className="btn bg-transparent ring-1 ring-inset ring-current hover:bg-black/5">
                Om os
              </Link>
            </div>
            {activities.length > 0 ? (
              <ol className="mt-10">
                {activities.map((activity, index) => {
                  const isSelected = activity.id === selectedId;
                  return (
                    <li key={activity.id} className="relative pb-8 last:pb-0">
                      {index < activities.length - 1 ? (
                        <span
                          aria-hidden
                          className="absolute top-3 -bottom-3 left-3 w-px -translate-x-1/2 bg-black/20"
                        />
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setSelectedId(activity.id)}
                        aria-pressed={isSelected}
                        className="flex w-full cursor-pointer items-start gap-3.5 text-left"
                      >
                        <span
                          className={`relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border-2 bg-[#ffeca1] ${
                            isSelected ? "border-black" : "border-black/30"
                          }`}
                        >
                          {isSelected ? <span className="size-3 rounded-full bg-black" /> : null}
                        </span>
                        <span className="flex flex-col">
                          <span
                            className={`text-sm font-medium tracking-wide ${isSelected ? "font-heading" : "opacity-60"}`}
                          >
                            {activity.title}
                          </span>
                          <span className={`text-sm ${isSelected ? "" : "opacity-60"}`}>
                            {activity.date}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : null}
          </div>
        </div>

        <div className="relative z-0 isolate min-h-[50vh] lg:min-h-dvh">
          <div className="absolute inset-0">
            <HeroMap origin={heroOrigin} destination={selected ?? heroOrigin} />
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
        <div className="relative mx-auto -mb-px h-8 w-52">
          <svg
            aria-hidden
            className="absolute inset-0 size-full text-background"
            viewBox="0 0 208 48"
            preserveAspectRatio="none"
          >
            <path
              fill="currentColor"
              d="M0 48 L34 12 C40 3 48 0 60 0 H148 C160 0 168 3 174 12 L208 48 Z"
            />
          </svg>
          <p className="relative flex h-full items-center justify-center text-xs font-medium tracking-widest text-black">
            gå på opdagelse
          </p>
        </div>
        <div className="h-16 rounded-t-4xl bg-background sm:h-20 lg:h-24" aria-hidden />
      </div>
    </section>
  );
}
