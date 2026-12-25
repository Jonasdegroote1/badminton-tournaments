import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function POST(req) {

  const denied = await requireAdmin();
  if (denied) return denied;

  const { pouleId } = await req.json();
  if (!Number.isInteger(pouleId)) {
    return new Response(JSON.stringify({ message: "pouleId is verplicht" }), { status: 400 });
  }


  try {
    // ✅ Stap 2: Haal teams op uit de database
    const teams = await prisma.team.findMany({ where: { pouleId: pouleId } });

    if (teams.length < 2) {
      return new Response(
        JSON.stringify({ message: "Not enough teams to generate matches." }),
        { status: 400 }
      );
    }

    // ✅ Herschik de wedstrijden via round-robin met betere verdeling
    function roundRobinOrder(teams) {
      const matches = [];
      for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
          matches.push([teams[i], teams[j]]);
        }
      }

      const result = [];
      const teamUsage = new Map(teams.map(team => [team.id, 0]));

      while (matches.length > 0) {
        matches.sort((a, b) => {
          const aScore = Math.max(teamUsage.get(a[0].id), teamUsage.get(a[1].id));
          const bScore = Math.max(teamUsage.get(b[0].id), teamUsage.get(b[1].id));
          return aScore - bScore;
        });

        const [teamA, teamB] = matches.shift();
        result.push([teamA, teamB]);
        teamUsage.set(teamA.id, result.length);
        teamUsage.set(teamB.id, result.length);
      }

      return result;
    }

    const orderedMatchPairs = roundRobinOrder(teams);

    // Oude wedstrijden vervangen in één transactie: bij een fout blijft alles staan.
    // Setscores en teamkoppelingen verdwijnen mee (cascade).
    const newMatches = await prisma.$transaction([
      prisma.match.deleteMany({ where: { pouleId } }),
      ...orderedMatchPairs.map(([teamA, teamB]) =>
        prisma.match.create({
          data: {
            pouleId,
            tournamentId: teamA.tournamentId,
            status: "Scheduled",
            teams: { create: [{ teamId: teamA.id }, { teamId: teamB.id }] },
          },
        })
      ),
    ]).then(([, ...created]) => created);

    return new Response(
      JSON.stringify({ message: "Matches regenerated successfully", matches: newMatches }),
      { status: 201 }
    );
  } catch (error) {
    console.error("❌ Error tijdens het genereren van wedstrijden:", error);
    return new Response(
      JSON.stringify({ message: "Error generating matches" }),
      { status: 500 }
    );
  }
}
