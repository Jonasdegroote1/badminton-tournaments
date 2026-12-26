"use client";
import useSWR from "swr";
import Link from "next/link";
import TournamentSelect from "@/components/TournamentSelect";
import { fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { roundName } from "@/lib/bracket";
import { playRounds } from "@/lib/order";
import { useTournament } from "@/lib/tournament";

const Teams = ({ match }) => (
  <>
    <strong>{teamName(match.teams[0]?.team)}</strong>
    <span className="muted">tegen</span>
    <strong>{teamName(match.teams[1]?.team)}</strong>
  </>
);

function Board({ tournament }) {
  const { data: poules, error } = useSWR(`/api/poules?tournamentId=${tournament.id}`, fetcher, { refreshInterval: 10000 });
  const { data: courts } = useSWR("/api/courts", fetcher);
  if (!poules || !courts) return <p className="muted">{error ? "Kan de wedstrijden niet laden." : "Laden..."}</p>;

  const matches = poules.flatMap((p) =>
    p.matches.map((m) => ({ ...m, pouleName: m.round ? `${p.name} · ${roundName(m.round)}` : p.name }))
  );
  const playing = matches.filter((m) => m.status !== "Played" && m.court).sort((a, b) => a.court.id - b.court.id);
  const next = playRounds(matches, courts.length).flat().slice(0, 6);

  return (
    <>
      <h2>Nu op het terrein</h2>
      {playing.length === 0 && <p className="muted">Er zijn nog geen terreinen toegewezen.</p>}
      <div className="grid">
        {playing.map((m) => (
          <article key={m.id} className="card court">
            <h3>{m.court.name}</h3>
            <Teams match={m} />
            <small className="muted">{m.pouleName}</small>
          </article>
        ))}
      </div>
      <h2>Straks aan de beurt</h2>
      {next.length === 0 && <p className="muted">Geen wedstrijden in de wachtrij.</p>}
      <ul className="card list">
        {next.map((m) => (
          <li key={m.id}>
            <span>{m.teams.map((t) => teamName(t.team)).join("  –  ")}</span>
            <small className="muted">{m.pouleName}</small>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function HallPage() {
  const { tournament } = useTournament();
  return (
    <main className="hall">
      <header className="page-header">
        <h1>🏸 {tournament?.name || "Zaalscherm"}</h1>
        <div className="actions">
          <TournamentSelect />
          <Link className="btn" href="/">Uitslagen</Link>
        </div>
      </header>
      {tournament && <Board key={tournament.id} tournament={tournament} />}
    </main>
  );
}
