"use client";
import "../../styles/components/sidebar.css";
import NavItem from "./NavItem";
import OtherTournaments from "./OtherTournaments";
import TournamentSelector from "./TournamentSelector";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <h2 className="sidebar-title">Tournament Admin</h2>

      <TournamentSelector />

      <nav className="sidebar-nav">
        <NavItem icon="🏠" label="Dashboard" href="/dashboard" active={pathname === "/dashboard"} />
        <NavItem icon="⚽" label="Poules" href="/dashboard/poules" active={pathname === "/dashboard/poules"} />
        <NavItem icon="👤" label="Players" href="/dashboard/players" active={pathname === "/dashboard/players"} />
        <NavItem icon="👥" label="Teams" href="/dashboard/teams" active={pathname === "/dashboard/teams"} />
        <NavItem icon="🏆" label="Matches" href="/dashboard/matches" active={pathname === "/dashboard/matches"} />
        <NavItem icon="📅" label="Schedule" href="/dashboard/schedule" active={pathname === "/dashboard/schedule"} />
        <NavItem icon="📊" label="Results" href="/dashboard/results" active={pathname === "/dashboard/results"} />
      </nav>

      <OtherTournaments 
        tournaments={[ 
          { name: "Afternoon Championship", time: "14:00 - 18:00" },
        ]}
      />
      
      <button 
        onClick={() => signOut({ callbackUrl: "/auth/login" })} 
        className="btn btn-logout"
      >
        Uitloggen
      </button>
    </aside>
  );
}
