"use client";
import { useState } from "react";
import { send } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { withdrawnTeams } from "@/lib/walkover";
import { useAutoFill, fillFreeCourts } from "@/lib/autoFill";
import { FormModal, Field, notify } from "./ui";

// Team dat vroeger weg moet (of zich toch weer meldt)
export default function WithdrawModal({ poule, teams, tournamentId, onClose, onSaved }) {
  const [teamId, setTeamId] = useState("");
  const out = withdrawnTeams(poule.matches);
  const isOut = out.has(Number(teamId));
  const open = poule.matches.filter((m) => !m.setResults.length && m.teams.some((t) => t.teamId === Number(teamId))).length;

  const save = async () => {
    try {
      if (isOut) {
        await send("DELETE", `/api/withdraw?teamId=${teamId}`);
        return;
      }
      const result = await send("POST", "/api/withdraw", { teamId: Number(teamId) });
      if (result.freedCourt && useAutoFill.getState().enabled) {
        try {
          await fillFreeCourts(tournamentId);
        } catch (error) {
          notify(`Team afgemeld, maar aanvullen mislukte: ${error.message}`, "error");
        }
      }
    } finally {
      await onSaved();
    }
  };

  return (
    <FormModal title="Team afmelden" submitLabel={isOut ? "Terug aanmelden" : "Afmelden"} onClose={onClose} onSubmit={save}>
      <Field label="Team">
        <select value={teamId} onChange={(e) => setTeamId(e.target.value)} required>
          <option value="">Kies een team</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>{teamName(team)}{out.has(team.id) ? " (afgemeld)" : ""}</option>
          ))}
        </select>
      </Field>
      {teamId && (
        <p className="warn">
          {isOut
            ? "De wedstrijden die door het afmelden verloren zijn, moeten weer gespeeld worden."
            : `${open} nog niet gespeelde wedstrijd(en) tellen als verloren (21-0 21-0). Gespeelde wedstrijden blijven staan.`}
        </p>
      )}
    </FormModal>
  );
}
