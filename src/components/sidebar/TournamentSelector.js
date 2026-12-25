"use client";

import { useEffect } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import useTournamentStore from "@/lib/tournamentStore"; // Zustand-store
import "../../styles/components/tournamentSelector.css";

export default function TournamentSelector() {
  const { data: tournaments = [], error } = useSWR("/api/tournaments", fetcher);
  const { selectedTournament, setSelectedTournament } = useTournamentStore();

  // Automatisch het eerstvolgende toernooi selecteren (of anders het laatste)
  useEffect(() => {
    if (selectedTournament || tournaments.length === 0) return;
    const sorted = [...tournaments].sort((a, b) => a.date.localeCompare(b.date));
    const today = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD, lokale tijd
    setSelectedTournament(sorted.find((t) => t.date >= today) || sorted[sorted.length - 1]);
  }, [tournaments, selectedTournament, setSelectedTournament]);

  // Functie om de maand en dag te extraheren
  const formatDate = (date) => {
    const d = new Date(date);
    const options = { month: '2-digit', day: '2-digit' }; // Weergave als MM/DD
    return d.toLocaleDateString('nl-NL', options); // Voor Nederlands formaat
  };

  return (
    <div className="tournament-selector">
      <label className="tournament-label">SELECT TOURNAMENT</label>
      <select 
        className="tournament-dropdown"
        value={selectedTournament ? selectedTournament.id : ""}
        onChange={(e) => {
          const selected = tournaments.find(t => t.id == e.target.value);
          setSelectedTournament(selected);
        }}
      >
        {tournaments.map((tournament) => (
          <option key={tournament.id} value={tournament.id}>
            {tournament.name} {formatDate(tournament.date)} {tournament.session}
          </option>
        ))}
      </select>
      {error && <p role="alert">Toernooien konden niet geladen worden.</p>}
    </div>
  );
}
