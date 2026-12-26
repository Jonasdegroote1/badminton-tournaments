"use client";
import { useState } from "react";
import ScoreModal from "@/components/ScoreModal";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { playOrder, nextAssignments } from "@/lib/order";
import { roundName } from "@/lib/bracket";
import WithTournament from "@/components/WithTournament";
import { PageHeader, Empty, Loading, attempt } from "@/components/ui";

function Schedule({ tournament }) {
  const { data: matches, mutate } = useSWR(`/api/matches?tournamentId=${tournament.id}`, fetcher);
  const { data: courts = [] } = useSWR("/api/courts", fetcher);

  const [scoring, setScoring] = useState(null);

  if (!matches) return <Loading />;

  const assign = (updates, message) =>
    attempt(async () => {
      try {
        for (const update of updates) await send("PUT", "/api/matches", update);
      } finally {
        await mutate();
      }
    }, message);

  const fill = () => {
    const updates = nextAssignments(matches, courts);
    assign(updates, updates.length ? `${updates.length} wedstrijden op een terrein gezet` : "Geen wedstrijd of terrein vrij");
  };

  const open = matches.filter((m) => m.status !== "Played");
  const queue = playOrder(matches);
  const sorted = [...open.filter((m) => m.courtId).sort((a, b) => a.courtId - b.courtId), ...queue];

  return (
    <>
      <PageHeader title="Planning" subtitle={`${open.length} wedstrijden te spelen`}>
        <button className="btn primary" onClick={fill} disabled={!open.length}>Vrije terreinen vullen</button>
      </PageHeader>

      {open.length === 0 ? (
        <Empty>Er staan geen wedstrijden meer te wachten.</Empty>
      ) : (
        <section className="card table-wrap">
          <table className="planning">
            <thead><tr><th>#</th><th>Terrein</th><th>Poule</th><th>Wedstrijd</th><th></th></tr></thead>
            <tbody>
              {sorted.map((match) => (
                <tr key={match.id} className={match.courtId ? "selected" : ""}>
                  <td className="turn">{match.courtId ? "▶" : queue.indexOf(match) + 1}</td>
                  <td>
                    <select value={match.courtId || ""} onChange={(e) => assign([{ id: match.id, courtId: Number(e.target.value) || null }])}>
                      <option value="">Wachtrij</option>
                      {courts.map((c) => (
                        <option key={c.id} value={c.id} disabled={open.some((m) => m.courtId === c.id && m.id !== match.id)}>{c.name}</option>
                      ))}
                    </select>
                  </td>
                  <td>{match.poule.name}{match.round ? ` · ${roundName(match.round)}` : ""}</td>
                  <td>{match.teams.map((t) => teamName(t.team)).join("  –  ")}</td>
                  <td className="row-actions">
                    <button className={`btn small ${match.courtId ? "primary" : ""}`} onClick={() => setScoring(match)}>Score</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {scoring && <ScoreModal match={scoring} onClose={() => setScoring(null)} onSaved={mutate} />}
    </>
  );
}

export default function SchedulePage() {
  return <WithTournament>{Schedule}</WithTournament>;
}
