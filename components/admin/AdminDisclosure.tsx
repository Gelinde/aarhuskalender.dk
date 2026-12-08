import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export default function AdminDisclosure({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-2xl bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-5 [&::-webkit-details-marker]:hidden [&::marker]:hidden">
        <h2 className="text-2xl tracking-normal">{title}</h2>
        <ChevronDown
          className="size-5 shrink-0 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="px-6 pb-6">
        {hint ? <p className="mb-4 text-sm">{hint}</p> : null}
        {children}
      </div>
    </details>
  );
}
