"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import ScoreModal from "@/components/ScoreModal";
import { roundName } from "@/lib/bracket";
import WithTournament from "@/components/WithTournament";
import { PageHeader, Empty, Loading, attempt } from "@/components/ui";

function Matches({ tournament }) {
  const { data: matches, mutate } = useSWR(`/api/matches?tournamentId=${tournament.id}`, fetcher);
  const [edit, setEdit] = useState(null); // wedstrijd waarvan de score open staat
  const [onlyOpen, setOnlyOpen] = useState(false);

  if (!matches) return <Loading />;

  const clear = (match) => {
    if (!window.confirm("Score van deze wedstrijd wissen?")) return;
    attempt(async () => {
      await send("DELETE", `/api/set-results?matchId=${match.id}`);
      await mutate();
    }, "Score gewist");
  };

  const groups = new Map();
  for (const match of matches) {
    if (onlyOpen && match.status === "Played") continue;
    if (!groups.has(match.pouleId)) groups.set(match.pouleId, { poule: match.poule, matches: [] });
    groups.get(match.pouleId).matches.push(match);
  }

  return (
    <>
      <PageHeader title="Wedstrijden" subtitle={`${matches.filter((m) => m.status === "Played").length} van ${matches.length} gespeeld`}>
        <label className="check"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Alleen nog te spelen</label>
      </PageHeader>

      {matches.length === 0 && <Empty>Nog geen wedstrijden. <Link href="/dashboard/poules">Maak ze aan bij de poules.</Link></Empty>}

      {[...groups.values()].map((group) => (
        <section key={group.poule.id}>
          <h2>{group.poule.name}</h2>
          <div className="grid">
            {group.matches.map((match) => (
              <article key={match.id} className="card match">
                <p className="muted">{match.round ? `${roundName(match.round)} · ` : ""}{match.court?.name || "Geen terrein"} · {match.status === "Played" ? "Gespeeld" : "Gepland"}</p>
                {match.teams.map((entry, side) => (
                  <div key={entry.id} className="match-row">
                    <span>{teamName(entry.team)}</span>
                    <strong>{match.setResults.map((s) => (side === 0 ? s.team1Score : s.team2Score)).join("  ")}</strong>
                  </div>
                ))}
                <div className="actions">
                  <button className="btn small primary" onClick={() => setEdit(match)}>{match.setResults.length ? "Score bewerken" : "Score invullen"}</button>
                  {match.setResults.length > 0 && <button className="btn small" onClick={() => clear(match)}>Wissen</button>}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      {edit && <ScoreModal match={edit} onClose={() => setEdit(null)} onSaved={mutate} />}
    </>
  );
}

export default function MatchesPage() {
  return <WithTournament>{Matches}</WithTournament>;
}
