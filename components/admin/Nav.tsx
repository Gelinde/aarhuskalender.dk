"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  FolderTree,
  LayoutDashboard,
  Map,
  MapPin,
  MessageSquare,
  UtensilsCrossed,
} from "lucide-react";

const links = [
  { href: "/spisebordet", label: "Oversigt", icon: LayoutDashboard, exact: true },
  { href: "/spisebordet/activities", label: "Aktiviteter", icon: CalendarDays },
  { href: "/spisebordet/restaurants", label: "Mad & drikke", icon: UtensilsCrossed },
  { href: "/spisebordet/venues", label: "Steder", icon: MapPin },
  { href: "/spisebordet/areas", label: "Områder", icon: Map },
  { href: "/spisebordet/categories", label: "Kategorier", icon: FolderTree },
  { href: "/spisebordet/submissions", label: "Forslag", icon: MessageSquare },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {links.map((link) => {
        const active = link.exact
          ? pathname === link.href
          : pathname === link.href || pathname.startsWith(`${link.href}/`);
        const Icon = link.icon;

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
              active ? "bg-black text-white" : "hover:bg-black/5"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
