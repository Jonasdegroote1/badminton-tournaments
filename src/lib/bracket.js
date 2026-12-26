// Eindfase (knock-out). In het schema: null = vrij (bye), 0 = winnaar nog niet bekend
export const roundName = (size) =>
  ({ 2: "Finale", 4: "Halve finales", 8: "Kwartfinales", 16: "Achtste finales" })[size] || `Ronde van ${size}`;

// Klassieke plaatsing: 1 en 2 kunnen elkaar pas in de finale treffen
export function seedOrder(size) {
  let order = [1];
  while (order.length < size) {
    const sum = order.length * 2 + 1;
    order = order.flatMap((seed) => [seed, sum - seed]);
  }
  return order;
}

// standings = per poule de gesorteerde stand. Eerst alle groepswinnaars, dan alle tweedes, ...
export function buildBracket(standings, perPoule) {
  const value = (r) => [r.won / (r.played || 1), (r.setsWon - r.setsLost) / (r.played || 1), (r.points - r.against) / (r.played || 1)];
  const better = (a, b) => value(b.row)[0] - value(a.row)[0] || value(b.row)[1] - value(a.row)[1] || value(b.row)[2] - value(a.row)[2];
  const seeds = [];
  let order = standings.map((rows, poule) => ({ row: rows[0], poule })).sort(better).map((x) => x.poule);
  for (let rank = 0; rank < perPoule; rank++) {
    for (const poule of order) seeds.push({ teamId: standings[poule][rank].teamId, poule });
  }
  let size = 2;
  while (size < seeds.length) size *= 2;
  const slots = seedOrder(size).map((seed) => seeds[seed - 1] ?? null);

  // Liefst niet meteen iemand uit de eigen poule
  const clash = (a, b) => a && b && a.poule === b.poule;
  for (let i = 0; i < size; i += 2) {
    if (!clash(slots[i], slots[i + 1])) continue;
    for (let j = 1; j < size; j += 2) {
      if (slots[j] && !clash(slots[i], slots[j]) && !clash(slots[j - 1], slots[i + 1])) {
        [slots[i + 1], slots[j]] = [slots[j], slots[i + 1]];
        break;
      }
    }
  }
  return slots.map((slot) => slot?.teamId ?? null);
}

export function winnerOf(match) {
  if (!match?.setResults?.length) return 0;
  const first = match.setResults.filter((s) => s.team1Score > s.team2Score).length;
  return match.teams[first > match.setResults.length / 2 ? 0 : 1].teamId;
}

export function rounds(slots, matches) {
  const result = [];
  let entrants = slots;
  while (entrants.length > 1) {
    const pairs = [];
    for (let i = 0; i < entrants.length; i += 2) {
      const [a, b] = [entrants[i], entrants[i + 1]];
      const match = a && b ? matches.find((m) => m.teams.every((t) => t.teamId === a || t.teamId === b)) : undefined;
      const winner = a === null ? b : b === null ? a : a && b ? winnerOf(match) : 0;
      pairs.push({ a, b, match, winner });
    }
    result.push({ size: entrants.length, pairs });
    entrants = pairs.map((p) => p.winner);
  }
  return result;
}

// Wat moet er gebeuren zodat de wedstrijden kloppen met de uitslagen tot nu toe?
export function syncPlan(slots, matches) {
  const create = [];
  const keep = new Set();
  for (const round of rounds(slots, matches)) {
    for (const { a, b, match } of round.pairs) {
      if (match) keep.add(match.id);
      else if (a && b) create.push({ a, b, round: round.size });
    }
  }
  return { create, remove: matches.filter((m) => !keep.has(m.id)) };
}
