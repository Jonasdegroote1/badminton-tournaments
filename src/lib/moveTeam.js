// Waarschuwing vóór een team met wedstrijden van poule verandert (of uitvalt). null = niets te verliezen
export function moveWarning(teamId, name, from, to) {
  const lost = from?.matches.filter((m) => m.teams.some((t) => t.teamId === teamId)) ?? [];
  if (!lost.length) return null;
  const played = lost.filter((m) => m.setResults.length).length;
  const others = to?.teams.filter((t) => t.id !== teamId).length ?? 0;
  const gained = to && (to.matches.length || others === 1) ? others : 0;
  return [
    to ? `${name} verplaatsen naar ${to.name}?` : `${name} uit ${from.name} halen?`,
    `• ${lost.length} wedstrijd(en) in ${from.name} verdwijnen` + (played ? `, waarvan ${played} al gespeeld (die uitslag vervalt)` : ""),
    gained ? `• ${gained} nieuwe wedstrijd(en) in ${to.name}` : null,
    "Alle andere wedstrijden en scores blijven staan.",
  ]
    .filter(Boolean)
    .join("\n");
}
