import Link from "next/link";
import type { ReactNode } from "react";

export default function PageHeader({
  title,
  action,
}: {
  title: string;
  action?: { href: string; label: string } | ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl tracking-normal">{title}</h1>
      {action &&
        (typeof action === "object" && action !== null && "href" in action ? (
          <Link href={action.href} className="btn">
            {action.label}
          </Link>
        ) : (
          action
        ))}
    </div>
  );
}
