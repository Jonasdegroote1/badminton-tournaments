"use client";
import Link from "next/link";
import { useTournament } from "@/lib/tournament";
import { Empty, Loading } from "./ui";

// Toont de pagina pas als er een toernooi gekozen is; key = verse state per toernooi
export default function WithTournament({ children: Page }) {
  const { tournament, loading } = useTournament();
  if (tournament) return <Page key={tournament.id} tournament={tournament} />;
  if (loading) return <Loading />;
  return (
    <Empty>
      Er is nog geen toernooi. <Link href="/dashboard">Maak er een aan in het overzicht.</Link>
    </Empty>
  );
}
