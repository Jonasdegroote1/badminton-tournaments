import { rounds, roundName } from "@/lib/bracket";
import { teamName } from "@/lib/calculateStandings";

export default function Bracket({ poule, teams }) {
  const names = new Map(teams.map((t) => [t.id, teamName(t)]));
  for (const match of poule.matches) for (const entry of match.teams) names.set(entry.teamId, teamName(entry.team));
  const all = rounds(poule.bracket, poule.matches);
  const champion = all.at(-1).pairs[0].winner;
  const label = (id) => (id === null ? "vrij" : id ? names.get(id) ?? "?" : "nog niet bekend");

  return (
    <>
      {champion > 0 && <p className="champion">🏆 Winnaar: {label(champion)}</p>}
      <div className="bracket">
        {all.map((round) => (
          <div key={round.size} className="round">
            <h3>{roundName(round.size)}</h3>
            {round.pairs.map((pair, i) => (
              <div key={i} className="pair">
                {[pair.a, pair.b].map((id, side) => {
                  const index = pair.match?.teams.findIndex((t) => t.teamId === id);
                  return (
                    <div key={side} className={`match-row ${id && pair.winner === id ? "winner" : ""}`}>
                      <span className={id ? "" : "muted"}>{label(id)}</span>
                      <strong>{index >= 0 ? pair.match.setResults.map((s) => (index === 0 ? s.team1Score : s.team2Score)).join("  ") : ""}</strong>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
