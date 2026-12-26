"use client";
import { useState } from "react";
import { send } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { checkSets, unusualSet } from "@/lib/scores";
import { useAutoFill, fillFreeCourts } from "@/lib/autoFill";
import { FormModal, notify } from "./ui";

const emptySet = () => ({ team1Score: "", team2Score: "" });

// Score invullen of corrigeren; gebruikt bij Wedstrijden en bij de Planning
export default function ScoreModal({ match, onClose, onSaved }) {
  const [sets, setSets] = useState(() => [0, 1, 2].map((i) => (match.setResults[i] ? { ...match.setResults[i] } : emptySet())));

  const change = (i, key, value) => setSets(sets.map((s, j) => (j === i ? { ...s, [key]: value } : s)));

  const save = async () => {
    // lege rijen achteraan negeren
    const filled = sets
      .filter((s) => s.team1Score !== "" || s.team2Score !== "")
      .map((s) => ({
        team1Score: s.team1Score === "" ? null : Number(s.team1Score),
        team2Score: s.team2Score === "" ? null : Number(s.team2Score),
      }));
    const error = checkSets(filled);
    if (error) throw new Error(error);
    const odd = unusualSet(filled);
    if (odd && !window.confirm(`Set ${odd} is geen gewone badmintonstand (tot 15 of tot 21). Toch opslaan?`)) {
      throw new Error(`Niet opgeslagen, controleer set ${odd}.`);
    }
    await send("PUT", "/api/set-results", { matchId: match.id, sets: filled });
    // alleen als er door deze uitslag een terrein vrijkomt (niet bij een correctie)
    if (match.courtId && match.status !== "Played" && useAutoFill.getState().enabled) {
      try {
        await fillFreeCourts(match.tournamentId);
      } catch (error) {
        notify(`Score bewaard, maar aanvullen mislukte: ${error.message}`, "error");
      }
    }
    await onSaved();
  };

  return (
    <FormModal title="Score" onClose={onClose} onSubmit={save}>
      <div className="score-grid">
        <span />
        <small>{teamName(match.teams[0]?.team)}</small>
        <small>{teamName(match.teams[1]?.team)}</small>
        {sets.map((set, i) => [
          <span key={`l${i}`}>Set {i + 1}</span>,
          ...["team1Score", "team2Score"].map((key) => (
            <input key={`${key}${i}`} type="number" min="0" inputMode="numeric" aria-label={`Set ${i + 1} ${key}`} value={set[key]} onChange={(e) => change(i, key, e.target.value)} />
          )),
        ])}
      </div>
    </FormModal>
  );
}
