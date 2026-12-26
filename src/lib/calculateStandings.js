export const teamName = (team) =>
  [team?.player1, team?.player2]
    .filter(Boolean)
    .map((p) => `${p.firstName} ${p.lastName}`)
    .join(" & ");

// Volgorde: gewonnen wedstrijden, setverschil, puntenverschil, gescoorde punten
export function calculateStandings(poule) {
  const rows = new Map(
    (poule.teams || []).map((team) => [
      team.id,
      { teamId: team.id, name: teamName(team), played: 0, won: 0, lost: 0, setsWon: 0, setsLost: 0, points: 0, against: 0 },
    ])
  );

  for (const match of poule.matches || []) {
    if (!match.setResults?.length || match.teams?.length !== 2) continue;
    const [a, b] = match.teams.map((t) => rows.get(t.teamId));
    if (!a || !b) continue;

    let setsA = 0;
    let setsB = 0;
    for (const set of match.setResults) {
      if (set.team1Score > set.team2Score) setsA++;
      else setsB++;
      a.points += set.team1Score;
      a.against += set.team2Score;
      b.points += set.team2Score;
      b.against += set.team1Score;
    }
    a.played++;
    b.played++;
    a.setsWon += setsA;
    a.setsLost += setsB;
    b.setsWon += setsB;
    b.setsLost += setsA;
    const [winner, loser] = setsA > setsB ? [a, b] : [b, a];
    winner.won++;
    loser.lost++;
  }

  return [...rows.values()].sort(
    (a, b) =>
      b.won - a.won ||
      b.setsWon - b.setsLost - (a.setsWon - a.setsLost) ||
      b.points - b.against - (a.points - a.against) ||
      b.points - a.points
  );
}
