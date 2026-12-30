import { calculateStandings } from "@/lib/calculateStandings";
import { withdrawnTeams } from "@/lib/walkover";

// Wie gaat er door? Uitvinken = doet niet mee met de eindfase, de volgende in de stand schuift op
export default function Qualifiers({ poule, perPoule, excluded, onToggle }) {
  const out = withdrawnTeams(poule.matches);
  let places = perPoule;

  return (
    <fieldset className="qualifiers">
      <legend>{poule.name}</legend>
      {calculateStandings(poule).map((row, i) => {
        const joins = !out.has(row.teamId) && !excluded.includes(row.teamId);
        const through = joins && places-- > 0;
        return (
          <label key={row.teamId} className="check">
            <input type="checkbox" checked={joins} disabled={out.has(row.teamId)} onChange={() => onToggle(row.teamId)} />
            <span>{i + 1}. {row.name} {out.has(row.teamId) && <small className="muted">(afgemeld)</small>}</span>
            {through && <span className="badge">gaat door</span>}
          </label>
        );
      })}
    </fieldset>
  );
}
