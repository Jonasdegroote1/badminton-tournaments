"use client";

import { useState, useEffect } from 'react';
import { fetcher } from "@/lib/fetcher";
import Modal from "../modal"; // Zorg ervoor dat je de juiste pad hebt voor je Modal component
import "../../styles/components/addTeamForm.css";

export default function AddTeamForm({ tournamentId, onClose, onTeamAdded }) {
  const [players, setPlayers] = useState([]);
  const [strengths, setStrengths] = useState([]);
  const [player1, setPlayer1] = useState("");
  const [player2, setPlayer2] = useState("");
  const [strengthId, setStrengthId] = useState("");
  const [error, setError] = useState('');

  // Haal spelers op
  useEffect(() => {
    fetcher('/api/players?tournamentId=' + tournamentId)
      .then(setPlayers)
      .catch(() => setError('Fout bij ophalen spelers'));
  }, [tournamentId]);

  // Haal sterktes op
  useEffect(() => {
    fetcher('/api/strength')
      .then(setStrengths)
      .catch((error) => console.error("Fout bij ophalen sterktes:", error));
  }, []);

  const handleAddTeam = () => {
    if (!player1 || !player2 || !strengthId) {
      setError('Alle velden moeten ingevuld zijn');
      return;
    }
    if (player1 === player2) {
      setError('Kies twee verschillende spelers');
      return;
    }

    // Cast de velden naar nummer (number) type
    const teamData = {
      player1Id: Number(player1),
      player2Id: Number(player2),
      strengthId: Number(strengthId),
      tournamentId: Number(tournamentId),
    };

    fetch('/api/team', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(teamData),
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Fout bij serveraanroep: ' + res.statusText);
        }
        return res.json();
      })
      .then(() => onTeamAdded())
      .catch((err) => {
        console.error("Fout bij toevoegen team:", err);
        alert('Fout bij het toevoegen van het team');
      });
  };

  return (
    <Modal onClose={onClose}>
      <div>
        <h3>Voeg team toe</h3>

        {error && <p style={{ color: 'red' }}>{error}</p>}

        <div>
          <label>Speler 1:</label>
          <select value={player1} onChange={(e) => setPlayer1(e.target.value)}>
            <option value="">Kies Speler 1</option>
            {players.map((player) => (
              <option key={player.id} value={player.id}>
                {player.firstName} {player.lastName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Speler 2:</label>
          <select value={player2} onChange={(e) => setPlayer2(e.target.value)}>
            <option value="">Kies Speler 2</option>
            {players.map((player) => (
              <option key={player.id} value={player.id}>
                {player.firstName} {player.lastName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Sterkte:</label>
          <select value={strengthId} onChange={(e) => setStrengthId(e.target.value)}>
            <option value="">Kies Sterkte</option>
            {strengths.map((strength) => (
              <option key={strength.id} value={strength.id}>
                {strength.name}
              </option>
            ))}
          </select>
        </div>

        <button className="btn add-team-button" onClick={handleAddTeam}>Voeg Team Toe</button>

        <button className="btn close-button" onClick={onClose}>Sluit Formulier</button>
      </div>
    </Modal>
  );
}
