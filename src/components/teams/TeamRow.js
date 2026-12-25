import "../../styles/components/teamRow.css";

export default function TeamRow({ team, onDeleted }) {

  const onDeleteTeam = () => {
    if (confirm(`Weet je zeker dat je team van ${team.player1.firstName} & ${team.player2 ? team.player2.firstName : ""} wilt verwijderen?`)) {
      // Gebruik de queryparameter teamId in de URL
      fetch(`/api/team?teamId=${team.id}`, {
        method: 'DELETE',
      })
        .then(async (res) => {
          if (!res.ok) {
            const body = await res.json().catch(() => null);
            throw new Error(body?.error || "Fout bij het verwijderen van het team.");
          }
          onDeleted();
        })
        .catch((err) => {
          console.error("Fout bij verwijderen team:", err);
          alert(err.message);
        });
    }
  };

  return (
    <div className="team-grid team-row">
      <div className="team-row_player">
        <p>{team.player1.firstName} {team.player1.lastName}</p>
      </div>
      <div className="team-row_player">
        <p>{team.player2 ? team.player2.firstName : "---"} {team.player2 ? team.player2.lastName : ""}</p>
      </div>

      <div className="team-row_poule">
        <p>{team.poule ? team.poule.name : "geen poule"}</p>
      </div>

      <div className="team-row_strength">
        <p>{team.strength.name}</p>
      </div>

      <div className="team-row_actions">
        <button className="btn" disabled title="Nog niet beschikbaar">Wijzigen</button>
        <button className="btn btn-danger" onClick={onDeleteTeam}>Verwijderen</button>
      </div>
    </div>
  );
}
