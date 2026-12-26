"use client";
import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { calculateStandings, teamName } from "@/lib/calculateStandings";
import { Empty, Loading } from "./ui";
import Bracket from "./Bracket";

// Gebruikt op de publieke pagina en in het dashboard
export default function Results({ tournament }) {
  const { data: poules, error } = useSWR(`/api/poules?tournamentId=${tournament.id}`, fetcher, { refreshInterval: 30000 });
  const [selectedId, setSelectedId] = useState(null);

  if (error) return <Empty>Resultaten konden niet geladen worden.</Empty>;
  if (!poules) return <Loading />;
  if (!poules.length) return <Empty>Er zijn nog geen poules voor dit toernooi.</Empty>;

  const poule = poules.find((p) => p.id === selectedId) || poules[0];
  const standings = calculateStandings(poule);
  const played = poule.matches.filter((m) => m.setResults.length);
  const teams = poules.flatMap((p) => p.teams);

  return (
    <>
      <div className="tabs">
        {poules.map((p) => (
          <button key={p.id} className={`btn ${p.id === poule.id ? "primary" : ""}`} onClick={() => setSelectedId(p.id)}>
            {p.name} {!p.bracket && <small>({p.strength.name})</small>}
          </button>
        ))}
      </div>

      {poule.bracket ? (
        <section className="card">
          <h2>{poule.name}</h2>
          <Bracket poule={poule} teams={teams} />
        </section>
      ) : (
      <section className="card">
        <h2>Stand {poule.name}</h2>
        <p className="muted">{played.length} van {poule.matches.length} wedstrijden gespeeld</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Team</th><th>Gesp.</th><th>W</th><th>V</th><th>Sets</th><th>Punten</th></tr>
            </thead>
            <tbody>
              {standings.map((row, i) => (
                <tr key={row.teamId}>
                  <td>{played.length === poule.matches.length && played.length && i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
                  <td>{row.name}</td>
                  <td>{row.played}</td>
                  <td><strong>{row.won}</strong></td>
                  <td>{row.lost}</td>
                  <td>{row.setsWon}-{row.setsLost}</td>
                  <td>{row.points}-{row.against}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {!poule.bracket && played.length > 0 && (
        <section className="card">
          <h2>Uitslagen</h2>
          <ul className="list">
            {played.map((match) => (
              <li key={match.id}>
                <span>{teamName(match.teams[0]?.team)} – {teamName(match.teams[1]?.team)}</span>
                <strong>{match.setResults.map((s) => `${s.team1Score}-${s.team2Score}`).join("  ")}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
