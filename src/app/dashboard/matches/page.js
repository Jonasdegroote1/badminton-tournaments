"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { checkSets, unusualSet } from "@/lib/scores";
import { roundName } from "@/lib/bracket";
import WithTournament from "@/components/WithTournament";
import { PageHeader, FormModal, Empty, Loading, attempt } from "@/components/ui";

const emptySet = () => ({ team1Score: "", team2Score: "" });

function Matches({ tournament }) {
  const { data: matches, mutate } = useSWR(`/api/matches?tournamentId=${tournament.id}`, fetcher);
  const [edit, setEdit] = useState(null); // { match, sets }
  const [onlyOpen, setOnlyOpen] = useState(false);

  if (!matches) return <Loading />;

  const open = (match) =>
    setEdit({ match, sets: [0, 1, 2].map((i) => (match.setResults[i] ? { ...match.setResults[i] } : emptySet())) });

  const change = (i, key, value) =>
    setEdit({ ...edit, sets: edit.sets.map((s, j) => (j === i ? { ...s, [key]: value } : s)) });

  const save = async () => {
    // lege rijen achteraan negeren
    const sets = edit.sets
      .filter((s) => s.team1Score !== "" || s.team2Score !== "")
      .map((s) => ({
        team1Score: s.team1Score === "" ? null : Number(s.team1Score),
        team2Score: s.team2Score === "" ? null : Number(s.team2Score),
      }));
    const error = checkSets(sets);
    if (error) throw new Error(error);
    const odd = unusualSet(sets);
    if (odd && !window.confirm(`Set ${odd} is geen gewone badmintonstand (tot 15 of tot 21). Toch opslaan?`)) {
      throw new Error(`Niet opgeslagen, controleer set ${odd}.`);
    }
    await send("PUT", "/api/set-results", { matchId: edit.match.id, sets });
    await mutate();
  };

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
                  <button className="btn small primary" onClick={() => open(match)}>{match.setResults.length ? "Score bewerken" : "Score invullen"}</button>
                  {match.setResults.length > 0 && <button className="btn small" onClick={() => clear(match)}>Wissen</button>}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      {edit && (
        <FormModal title="Score" onClose={() => setEdit(null)} onSubmit={save}>
          <div className="score-grid">
            <span />
            <small>{teamName(edit.match.teams[0]?.team)}</small>
            <small>{teamName(edit.match.teams[1]?.team)}</small>
            {edit.sets.map((set, i) => [
              <span key={`l${i}`}>Set {i + 1}</span>,
              ...["team1Score", "team2Score"].map((key) => (
                <input key={`${key}${i}`} type="number" min="0" inputMode="numeric" aria-label={`Set ${i + 1} ${key}`} value={set[key]} onChange={(e) => change(i, key, e.target.value)} />
              )),
            ])}
          </div>
        </FormModal>
      )}
    </>
  );
}

export default function MatchesPage() {
  return <WithTournament>{Matches}</WithTournament>;
}
