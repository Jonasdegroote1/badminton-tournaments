import { route, body, query, id, fail } from "@/lib/route";
import { checkSets } from "@/lib/scores";
import { saveResult as replace } from "@/lib/saveResult";

// Scores opslaan of corrigeren
export const PUT = route(async (req) => {
  const input = await body(req);
  const matchId = id(input.matchId, "wedstrijd");
  const error = checkSets(input.sets);
  if (error) fail(error);
  await replace(matchId, input.sets, "Played");
});

export const DELETE = route(async (req) => {
  await replace(id(query(req, "matchId"), "wedstrijd"), [], "Scheduled");
});
