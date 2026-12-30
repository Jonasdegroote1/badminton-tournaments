"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import TournamentSelect from "./TournamentSelect";

const LINKS = [
  ["/dashboard", "🏠", "Overzicht"],
  ["/dashboard/players", "👤", "Spelers"],
  ["/dashboard/teams", "👥", "Teams"],
  ["/dashboard/poules", "🧩", "Poules"],
  ["/dashboard/matches", "🏸", "Wedstrijden"],
  ["/dashboard/schedule", "📅", "Planning"],
  ["/dashboard/results", "🏆", "Resultaten"],
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <div className="brand">Tornooibeheer</div>
      <TournamentSelect />
      <nav>
        {LINKS.map(([href, icon, label]) => (
          <Link key={href} href={href} className={pathname === href ? "active" : ""}>
            <span aria-hidden>{icon}</span> {label}
          </Link>
        ))}
      </nav>
      <div className="sidebar-footer">
        <Link href="/">Publieke pagina ↗</Link>
        <Link href="/dashboard/invite">+ Iemand uitnodigen</Link>
        <button className="btn" onClick={() => signOut({ callbackUrl: "/auth/login" })}>Uitloggen</button>
      </div>
    </aside>
  );
}
