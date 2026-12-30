"use client";
import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { calculateStandings, teamName } from "@/lib/calculateStandings";
import { Empty, Loading } from "./ui";
import Bracket from "./Bracket";
import { forfeitSide, withdrawnTeams } from "@/lib/walkover";

// Eén wedstrijd als scorebord: teams onder elkaar, per set een kolom, winnaar vet
function Score({ match }) {
  const sets = match.setResults.map((s) => [s.team1Score, s.team2Score]);
  const won = [0, 1].map((side) => sets.filter((set) => set[side] > set[1 - side]).length);

  return (
    <div className="score">
      {[0, 1].map((side) => (
        <div key={side} className={`score-row ${won[side] > won[1 - side] ? "winner" : ""}`}>
          <span className="score-team">
            {teamName(match.teams[side]?.team)} {forfeitSide(match) === side && <span className="badge">opgave</span>}
          </span>
          {sets.map((set, i) => (
            <span key={i} className={`score-set ${set[side] > set[1 - side] ? "set-won" : ""}`}>{set[side]}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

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
          <table className="standings">
            <thead>
              <tr>
                <th rowSpan={2}>#</th>
                <th rowSpan={2}>Team</th>
                <th colSpan={3} className="group">Wedstrijden</th>
                <th colSpan={2} className="group">Sets</th>
                <th rowSpan={2} className="num group">Punten</th>
              </tr>
              <tr>
                <th className="num group">Gesp.</th>
                <th className="num" title="Gewonnen">W</th>
                <th className="num" title="Verloren">V</th>
                <th className="num group" title="Gewonnen">W</th>
                <th className="num" title="Verloren">V</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row, i) => (
                <tr key={row.teamId}>
                  <td>{played.length === poule.matches.length && played.length && i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
                  <td className="team">
                    {row.name} {withdrawnTeams(poule.matches).has(row.teamId) && <span className="badge">afgemeld</span>}
                  </td>
                  <td className="num group">{row.played}</td>
                  <td className="num won">{row.won}</td>
                  <td className="num">{row.lost}</td>
                  <td className="num group">{row.setsWon}</td>
                  <td className="num">{row.setsLost}</td>
                  <td className="num group">{row.points}</td>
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
          <div className="scores">
            {played.map((match) => (
              <Score key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
