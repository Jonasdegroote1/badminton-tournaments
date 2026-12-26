"use client";
import { useState } from "react";
import ScoreModal from "@/components/ScoreModal";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { useAutoFill } from "@/lib/autoFill";
import { playRounds, nextAssignments } from "@/lib/order";
import { roundName } from "@/lib/bracket";
import WithTournament from "@/components/WithTournament";
import { PageHeader, Empty, Loading, attempt } from "@/components/ui";

function Schedule({ tournament }) {
  const { data: matches, mutate } = useSWR(`/api/matches?tournamentId=${tournament.id}`, fetcher);
  const { data: courts = [] } = useSWR("/api/courts", fetcher);

  const [scoring, setScoring] = useState(null);
  const { enabled, setEnabled, called, call, dismiss } = useAutoFill();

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
    call(updates);
    assign(updates, updates.length ? `${updates.length} wedstrijden op een terrein gezet` : "Geen wedstrijd of terrein vrij");
  };

  const open = matches.filter((m) => m.status !== "Played");
  // alleen tonen wat nog altijd op dat terrein staat en niet gespeeld is
  const fresh = open
    .filter((m) => called.some((c) => c.id === m.id && c.courtId === m.courtId))
    .sort((a, b) => a.courtId - b.courtId);
  const isFresh = (match) => fresh.some((m) => m.id === match.id);
  const courtName = (id) => courts.find((c) => c.id === id)?.name;

  const groups = [
    { title: "Nu op het terrein", list: open.filter((m) => m.courtId).sort((a, b) => a.courtId - b.courtId) },
    ...playRounds(matches, courts.length).map((list, i) => ({ title: `Ronde ${i + 1}`, list })),
  ].filter((group) => group.list.length);

  return (
    <>
      <PageHeader title="Planning" subtitle={`${open.length} wedstrijden te spelen`}>
        <label className="check">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Automatisch aanvullen
        </label>
        <button className="btn primary" onClick={fill} disabled={!open.length}>Vrije terreinen vullen</button>
      </PageHeader>

      {fresh.length > 0 && (
        <section className="card called" aria-live="polite">
          <div className="card-head">
            <h2>📣 Om te roepen</h2>
            <button className="btn small primary" onClick={() => dismiss(fresh.map((m) => m.id))}>Omgeroepen</button>
          </div>
          <ul className="list">
            {fresh.map((m) => (
              <li key={m.id}>
                <strong>{courtName(m.courtId)}</strong>
                <span>{m.teams.map((t) => teamName(t.team)).join("  –  ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {open.length === 0 ? (
        <Empty>Er staan geen wedstrijden meer te wachten.</Empty>
      ) : (
        <section className="card table-wrap">
          <table className="planning">
            <thead><tr><th>Terrein</th><th>Poule</th><th>Wedstrijd</th><th></th></tr></thead>
            <tbody>
              {groups.map((group) => [
                <tr key={group.title} className="round-head">
                  <td colSpan={4}>{group.title}</td>
                </tr>,
                ...group.list.map((match) => (
                    <tr key={match.id} className={`${match.courtId ? "selected" : ""} ${isFresh(match) ? "fresh" : ""}`}>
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
                )),
              ])}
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
