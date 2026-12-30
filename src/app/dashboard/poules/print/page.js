"use client";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { playRounds } from "@/lib/order";
import { workbook } from "@/lib/xlsx";
import { pouleSheet } from "@/lib/pouleSheet";
import WithTournament from "@/components/WithTournament";
import { PageHeader, Empty, Loading } from "@/components/ui";

// Papieren reserve: een blad per poule, of een scorebriefje per wedstrijd (zes per blad)
function Print({ tournament }) {
  const { data: matches } = useSWR(`/api/matches?tournamentId=${tournament.id}`, fetcher);
  const { data: courts } = useSWR("/api/courts", fetcher);
  const [kind, setKind] = useState("poules");

  if (!matches || !courts) return <Loading />;

  // alles als nog te spelen bekijken, zo blijft de volgorde op papier volledig
  const rounds = playRounds(matches.map((m) => ({ ...m, courtId: null, status: "Planned" })), courts.length);
  const poules = new Map();
  rounds.forEach((round, i) =>
    round.forEach((match) => {
      if (!poules.has(match.poule.id)) poules.set(match.poule.id, { ...match.poule, matches: [], teams: new Map() });
      const poule = poules.get(match.poule.id);
      poule.matches.push({ ...match, number: i + 1 });
      match.teams.forEach((t) => poule.teams.set(t.teamId, teamName(t.team)));
    })
  );

  const slips = rounds.flatMap((round, i) => round.map((match) => ({ ...match, number: i + 1 })));
  const pages = [];
  for (let i = 0; i < slips.length; i += 6) pages.push(slips.slice(i, i + 6));

  const sorted = [...poules.values()].sort((a, b) => a.name.localeCompare(b.name));

  const download = () => {
    const sheets = sorted.map((poule) =>
      pouleSheet(
        {
          name: poule.name,
          teams: [...poule.teams.values()],
          matches: poule.matches.map((m) => ({
            number: m.number,
            teams: m.teams.map((t) => teamName(t.team)),
            sets: (m.setResults || []).map((s) => [s.team1Score, s.team2Score]),
          })),
        },
        tournament.name
      )
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([workbook(sheets)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    link.download = `${tournament.name} poules.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  return (
    <>
      <div className="no-print">
        <PageHeader title="Reserve zonder wifi" subtitle="Druk af of download naar Excel vóór het tornooi.">
          <Link className="btn" href="/dashboard/poules">Terug</Link>
          <button className="btn" onClick={download} disabled={!poules.size}>⬇ Excel</button>
          <button className="btn primary" onClick={() => window.print()} disabled={!poules.size}>🖨 Afdrukken</button>
        </PageHeader>
        <div className="tabs">
          <button className={`btn ${kind === "poules" ? "primary" : ""}`} onClick={() => setKind("poules")}>Per poule</button>
          <button className={`btn ${kind === "matches" ? "primary" : ""}`} onClick={() => setKind("matches")}>Per wedstrijd</button>
        </div>
      </div>

      {!poules.size && <Empty>Er zijn nog geen wedstrijden om af te drukken.</Empty>}

      {kind === "matches" && pages.map((page, i) => (
        <div key={i} className="slips">
          {page.map((match) => <Slip key={match.id} match={match} />)}
        </div>
      ))}

      {kind === "poules" && sorted.map((poule) => (
        <section key={poule.id} className="card sheet">
          <header>
            <h2>{poule.name}</h2>
            <span>{tournament.name}</span>
          </header>

          <table>
            <thead>
              <tr><th>Team</th><th className="box">Gewonnen</th><th className="box">Sets</th><th className="box">Punten</th><th className="box">Plaats</th></tr>
            </thead>
            <tbody>
              {[...poule.teams].map(([id, name]) => (
                <tr key={id}>
                  <td>{name}</td>
                  <td /><td /><td /><td />
                </tr>
              ))}
            </tbody>
          </table>

          <h3>Wedstrijden</h3>
          <table>
            <thead>
              <tr><th className="small">Ronde</th><th className="small">Terrein</th><th>Team</th><th className="box">Set 1</th><th className="box">Set 2</th><th className="box">Set 3</th></tr>
            </thead>
            {poule.matches.map((match) => (
              <tbody key={match.id}>
                {match.teams.map((t, side) => (
                  <tr key={t.teamId}>
                    {side === 0 && <td rowSpan={2} className="small">{match.number}</td>}
                    {side === 0 && <td rowSpan={2} className="small" />}
                    <td>{teamName(t.team)}</td>
                    {[0, 1, 2].map((i) => (
                      <td key={i} className="box">{match.setResults?.[i]?.[side ? "team2Score" : "team1Score"]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </section>
      ))}
    </>
  );
}

function Slip({ match }) {
  return (
    <section className="card slip">
      <div className="card-head">
        <strong>{match.poule.name}</strong>
        <span>Ronde {match.number} · Terrein ____</span>
      </div>
      <table>
        <thead>
          <tr><th>Team</th><th>Set 1</th><th>Set 2</th><th>Set 3</th></tr>
        </thead>
        <tbody>
          {match.teams.map((t, side) => (
            <tr key={t.teamId}>
              <td>{teamName(t.team)}</td>
              {[0, 1, 2].map((i) => (
                <td key={i} className="box">{match.setResults?.[i]?.[side ? "team2Score" : "team1Score"]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>Winnaar: ______________________________</p>
    </section>
  );
}

export default function PrintPage() {
  return <WithTournament>{Print}</WithTournament>;
}
