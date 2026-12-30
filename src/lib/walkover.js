// Een team dat vroeger weg moet, verliest zijn resterende wedstrijden met 21-0 21-0.
// Die uitslag komt in een echte wedstrijd niet voor, dus er is geen extra kolom in de database nodig.

// side = 0 (team1) of 1 (team2): het team dat opgeeft
export const walkoverSets = (side) => [0, 1].map(() => (side === 0 ? { team1Score: 0, team2Score: 21 } : { team1Score: 21, team2Score: 0 }));

// Welke kant gaf op? 0, 1 of null
export function forfeitSide(match) {
  const sets = match.setResults || [];
  if (sets.length !== 2) return null;
  const all = (a, b) => sets.every((s) => s.team1Score === a && s.team2Score === b);
  return all(0, 21) ? 0 : all(21, 0) ? 1 : null;
}

export const forfeitedBy = (match, teamId) => {
  const side = forfeitSide(match);
  return side !== null && match.teams[side]?.teamId === teamId;
};

export const withdrawnTeams = (matches) =>
  new Set(matches.map((m) => m.teams[forfeitSide(m)]?.teamId).filter(Boolean));
