import { useState, useEffect } from "react";
import PouleCard from "./PouleCard";
import "../../styles/components/pouleManagement.css";
import useTournamentStore from "@/lib/tournamentStore";
import { fetcher } from "@/lib/fetcher";

export default function PouleManagement({ poules, setPoules }) {
  const { selectedTournament } = useTournamentStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Haal de poules op bij het selecteren van een toernooi
  useEffect(() => {
    if (!selectedTournament) return;
    setLoading(true);
    setError(null);

    fetcher(`/api/poules?tournamentId=${selectedTournament.id}`)
      .then(setPoules)
      .catch(() => setError("Er is een fout opgetreden bij het ophalen van de poules."))
      .finally(() => setLoading(false));
  }, [selectedTournament, setPoules]);

  // Voert een wijziging uit en haalt daarna de echte toestand opnieuw op
  const change = async (url, method, body) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Fout ${res.status}`);
      setPoules(await fetcher(`/api/poules?tournamentId=${selectedTournament.id}`));
    } catch (error) {
      console.error("Fout bij aanpassen poule:", error);
      alert("De wijziging is niet gelukt.");
    }
  };

  const handleDeletePoule = (id) => {
    if (window.confirm("Weet je zeker dat je deze poule wilt verwijderen? Ook de wedstrijden en scores verdwijnen.")) {
      change("/api/poules", "DELETE", { id });
    }
  };

  const handleRemoveTeam = (teamId, pouleId) =>
    change("/api/remove-team-from-poule", "PUT", { teamId, pouleId });

  const handleAddTeamToPoule = (teamId, pouleId) =>
    change("/api/add-team-to-poule", "PUT", { teamId, pouleId });

  return (
    <div className="poule-management">
      {loading && <p>De poules worden geladen...</p>}
      {error && <p className="error-message">{error}</p>}
      
      {poules.length === 0 ? <p>Geen poules gevonden voor dit toernooi.</p> : null}

      <ul className="poule-list">
        {poules.map((poule) => (
          <PouleCard 
            key={poule.id} 
            data={poule} 
            onDelete={handleDeletePoule} 
            onRemoveTeam={handleRemoveTeam} 
            handleAddTeamToPoule={handleAddTeamToPoule} // Deze functie doorgeven aan PouleCard
          />
        ))}
      </ul>
    </div>
  );
}
