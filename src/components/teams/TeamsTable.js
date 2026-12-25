"use client";

import { useEffect, useState } from "react";
import { fetcher } from "@/lib/fetcher";
import AddTeamForm from "./AddTeamForm";
import useTournamentStore from "@/lib/tournamentStore";
import "../../styles/components/teamsTable.css";
import TeamRow from "./TeamRow";

export default function TeamsTable() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddTeamForm, setShowAddTeamForm] = useState(false);
  const [addTeamSuccess, setAddTeamSuccess] = useState(false);
  const [version, setVersion] = useState(0); // verhogen = lijst opnieuw ophalen

  const selectedTournament = useTournamentStore((state) => state.selectedTournament);

  useEffect(() => {
    if (!selectedTournament) return;
    setError(null);

    fetcher(`/api/team/available?tournamentId=${selectedTournament.id}`)
      .then(setTeams)
      .catch(() => setError("Fout bij het laden van teams."))
      .finally(() => setLoading(false));
  }, [selectedTournament, version]);

  if (!selectedTournament) return <p>Selecteer eerst een toernooi.</p>;
  if (loading) return <p>Teams worden geladen...</p>;
  if (error) return <p>{error}</p>;

  const handleAddTeam = () => {
    setShowAddTeamForm(true); 
  };

  const handleCloseForm = () => {
    setShowAddTeamForm(false);
    setAddTeamSuccess(false);
  };

  const reload = () => setVersion((v) => v + 1);

  const handleTeamAdded = () => {
    setAddTeamSuccess(true);
    setShowAddTeamForm(false);
    reload();
  };

  return (
    <>
      {addTeamSuccess && <p className="success-message">Team succesvol toegevoegd!</p>}

      <div className="add-team-button-container">
        <button className="btn btn-primary" onClick={handleAddTeam}>
          Voeg team toe
        </button>
      </div>

      {showAddTeamForm && (
        <div className="add-team-form-container">
          <AddTeamForm
            tournamentId={selectedTournament.id}
            onClose={handleCloseForm}
            onTeamAdded={handleTeamAdded} 
          />
        </div>
      )}

      <div className="team-grid teams-table-header">
        <div>Speler 1</div>
        <div>Speler 2</div>
        <div>Poule</div>
        <div>Sterkte</div>
        <div>Acties</div>
      </div>

      <ul className="teams-table-list">
        {teams.map((team) => (
          <TeamRow key={team.id} team={team} onDeleted={reload} />
        ))}
      </ul>
    </>
  );
}
