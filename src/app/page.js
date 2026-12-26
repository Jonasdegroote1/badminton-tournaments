"use client";
import Link from "next/link";
import TournamentSelect from "@/components/TournamentSelect";
import Results from "@/components/Results";
import { Empty } from "@/components/ui";
import { useTournament } from "@/lib/tournament";

export default function Home() {
  const { tournament, loading } = useTournament();
  return (
    <main className="public">
      <header className="page-header">
        <h1>🏸 Uitslagen</h1>
        <Link className="btn" href="/dashboard">Beheer</Link>
      </header>
      <div className="card"><TournamentSelect /></div>
      {tournament ? <Results key={tournament.id} tournament={tournament} /> : !loading && <Empty>Er zijn nog geen toernooien.</Empty>}
    </main>
  );
}
