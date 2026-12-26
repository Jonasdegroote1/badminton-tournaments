"use client";
import { useTournament, formatDate } from "@/lib/tournament";

export default function TournamentSelect() {
  const { tournaments, tournament, select, error } = useTournament();
  return (
    <label className="field">
      <span>Toernooi</span>
      <select value={tournament?.id || ""} onChange={(e) => select(Number(e.target.value))} disabled={!tournaments.length}>
        {!tournaments.length && <option value="">{error ? "Laden mislukt" : "Nog geen toernooien"}</option>}
        {tournaments.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name} · {formatDate(t.date)} · {t.session}
          </option>
        ))}
      </select>
    </label>
  );
}
