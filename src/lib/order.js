// Speelvolgorde: eerst rust, dan gelijk opschuiven, poules afwisselen; eindfase achteraan
const playersOf = (match) => match.teams.flatMap((t) => [t.team.player1?.id, t.team.player2?.id]).filter(Boolean);
const isPlayed = (match) => match.status === "Played";

// Wedstrijden zonder terrein die nog gespeeld moeten worden, in de volgorde waarin ze best aan bod komen
export function playOrder(matches) {
  const lastTurn = new Map(); // speler -> beurt waarin die het laatst speelde
  const count = new Map(); // team -> aantal gespeelde of ingeplande wedstrijden
  const pouleTurn = new Map();

  const take = (match, turn) => {
    playersOf(match).forEach((id) => lastTurn.set(id, turn));
    match.teams.forEach((t) => count.set(t.teamId, (count.get(t.teamId) || 0) + 1));
    pouleTurn.set(match.pouleId, turn);
  };

  const queue = matches.filter((m) => !isPlayed(m) && !m.courtId);
  // Hoeveel beurten rust we minstens proberen te geven
  const teams = new Set(queue.flatMap((m) => m.teams.map((t) => t.teamId)));
  const window = Math.max(1, Math.min(6, Math.floor(teams.size / 4)));
  const tired = (match, turn) =>
    Math.max(0, ...playersOf(match).map((id) => (lastTurn.has(id) ? window + 1 - (turn - lastTurn.get(id)) : 0)));

  // Uitgangspunt: wat al gespeeld is (laatst afgewerkt = recentst) en wie nu op het terrein staat
  matches
    .filter(isPlayed)
    .sort((a, b) => String(a.updatedAt).localeCompare(String(b.updatedAt)))
    .forEach((match, i, all) => take(match, i + 1 - all.length));
  matches.filter((m) => !isPlayed(m) && m.courtId).forEach((match) => take(match, 0));

  const result = [];
  for (let turn = 1; queue.length; turn++) {
    const score = (m) => [
      m.round ? 1 : 0,
      tired(m, turn),
      m.teams.reduce((sum, t) => sum + (count.get(t.teamId) || 0), 0),
      pouleTurn.get(m.pouleId) ?? -10000,
      m.id,
    ];
    const compare = (a, b) => {
      const [x, y] = [score(a), score(b)];
      const i = x.findIndex((value, k) => value !== y[k]);
      return i === -1 ? 0 : x[i] - y[i];
    };
    const next = queue.reduce((best, match) => (compare(match, best) < 0 ? match : best));
    queue.splice(queue.indexOf(next), 1);
    take(next, turn);
    result.push(next);
  }
  return result;
}

// Vult de vrije terreinen met de eerstvolgende wedstrijden waarvan niemand al aan het spelen is
export function nextAssignments(matches, courts) {
  const open = matches.filter((m) => !isPlayed(m));
  const busy = new Set(open.filter((m) => m.courtId).flatMap(playersOf));
  const free = courts.filter((c) => !open.some((m) => m.courtId === c.id));
  const result = [];
  for (const match of playOrder(matches)) {
    if (!free.length) break;
    const players = playersOf(match);
    if (players.some((id) => busy.has(id))) continue;
    players.forEach((id) => busy.add(id));
    result.push({ id: match.id, courtId: free.shift().id });
  }
  return result;
}
