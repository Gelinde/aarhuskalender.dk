import Link from "next/link";
import { ArrowRight } from "lucide-react";

type SectionHeadingProps = {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
};

export default function SectionHeading({
  title,
  description,
  href,
  linkLabel,
}: SectionHeadingProps) {
  return (
    <div className="mb-10 grid items-end gap-8 md:grid-cols-2">
      <h2>{title}</h2>
      <div>
        <p>{description}</p>
        <Link
          href={href}
          className="mt-3 inline-flex items-center text-black gap-1.5 border-b border-current pb-0.5 text-sm font-semibold uppercase tracking-wide"
        >
          {linkLabel}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
