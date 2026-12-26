// Speelvolgorde in rondes: binnen een ronde speelt niemand twee keer en er zijn niet meer duels dan terreinen
const playersOf = (match) => match.teams.flatMap((t) => [t.team.player1?.id, t.team.player2?.id]).filter(Boolean);
const isPlayed = (match) => match.status === "Played";

// Rondes met de wedstrijden die nog geen terrein hebben. Eindfase komt na de poulewedstrijden.
export function playRounds(matches, courtCount) {
  let queue = matches.filter((m) => !isPlayed(m) && !m.courtId).sort((a, b) => a.id - b.id);
  const lastRound = new Map(); // speler -> laatste ronde
  // wie nu op het terrein staat, telt als ronde 0
  matches.filter((m) => !isPlayed(m) && m.courtId).forEach((m) => playersOf(m).forEach((id) => lastRound.set(id, 0)));

  const rounds = [];
  while (queue.length) {
    const number = rounds.length + 1;
    const left = new Map(); // team -> nog te spelen
    queue.forEach((m) => m.teams.forEach((t) => left.set(t.teamId, (left.get(t.teamId) || 0) + 1)));
    const score = (m) => [
      m.round ? 1 : 0,
      // wie nog het meest moet spelen eerst, zo zijn er zo weinig mogelijk rondes
      -Math.max(...m.teams.map((t) => left.get(t.teamId))),
      // dan wie het langst gewacht heeft
      Math.max(...playersOf(m).map((id) => lastRound.get(id) ?? -1)),
      m.id,
    ];
    const sorted = queue
      .map((match) => ({ match, key: score(match) }))
      .sort((a, b) => {
        const i = a.key.findIndex((value, k) => value !== b.key[k]);
        return i === -1 ? 0 : a.key[i] - b.key[i];
      });

    const playing = new Set();
    const round = [];
    for (const { match } of sorted) {
      if (round.length >= Math.max(1, courtCount)) break;
      if (round.length && match.round && !round[0].round) break;
      const players = playersOf(match);
      if (players.some((id) => playing.has(id))) continue;
      players.forEach((id) => playing.add(id));
      round.push(match);
    }
    round.forEach((m) => playersOf(m).forEach((id) => lastRound.set(id, number)));
    queue = queue.filter((m) => !round.includes(m));
    rounds.push(round);
  }
  return rounds;
}

// Vult de vrije terreinen met de eerstvolgende wedstrijden waarvan niemand al aan het spelen is
export function nextAssignments(matches, courts) {
  const open = matches.filter((m) => !isPlayed(m));
  const busy = new Set(open.filter((m) => m.courtId).flatMap(playersOf));
  const free = courts.filter((c) => !open.some((m) => m.courtId === c.id));
  const result = [];
  for (const match of playRounds(matches, courts.length).flat()) {
    if (!free.length) break;
    const players = playersOf(match);
    if (players.some((id) => busy.has(id))) continue;
    players.forEach((id) => busy.add(id));
    result.push({ id: match.id, courtId: free.shift().id });
  }
  return result;
}
