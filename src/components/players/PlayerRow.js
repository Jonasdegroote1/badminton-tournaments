export default function PlayerRow({ player, tournamentId, onRemoved }) {
  const teamDelete = () => {
    if (confirm(`Weet je zeker dat je ${player.firstName} ${player.lastName} uit dit toernooi wilt verwijderen?`)) {
      fetch(`/api/player-tournament?playerId=${player.id}&tournamentId=${tournamentId}`, {
        method: 'DELETE',
      })
        .then(async (res) => {
          if (!res.ok) {
            const body = await res.json().catch(() => null);
            throw new Error(body?.error || "Fout bij het verwijderen van de speler uit het toernooi.");
          }
          onRemoved(player.id);
        })
        .catch((err) => {
          console.error("Fout bij verwijderen speler:", err);
          alert(err.message);
        });
    }
  };

  return (
    <div className="player-row">
      <p>{player.firstName} {player.lastName}</p>
      <p>{player.club?.name || "-"}</p>
      <p>{player.mail}</p>
      <p>{player.phone}</p>
      <div className="player-row-actions">
        <button className="btn btn-small btn-primary" disabled title="Nog niet beschikbaar">edit</button>
        <button className="btn btn-small btn-delete" onClick={teamDelete}>
          delete
        </button>
      </div>
    </div>
  );
}
