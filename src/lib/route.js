// Server: gedeelde afhandeling van rechten en fouten voor alle API-routes
import { requireAdmin } from "@/lib/auth";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function fail(message, status = 400) {
  throw new HttpError(status, message);
}

export function route(fn, { isPublic = false } = {}) {
  return async (request) => {
    if (!isPublic) {
      const denied = await requireAdmin();
      if (denied) return denied;
    }
    try {
      const result = await fn(request);
      return result instanceof Response ? result : Response.json(result ?? { ok: true });
    } catch (error) {
      if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
      if (error.code === "P2002") return Response.json({ error: "Dit bestaat al (naam, e-mail of gsm)." }, { status: 409 });
      if (error.code === "P2025") return Response.json({ error: "Niet gevonden." }, { status: 404 });
      console.error(error);
      return Response.json({ error: "Er ging iets mis op de server." }, { status: 500 });
    }
  };
}

export const body = (request) => request.json().catch(() => fail("Ongeldige gegevens."));
export const query = (request, key) => Number(new URL(request.url).searchParams.get(key)) || null;
export const id = (value, label = "id") => (Number.isInteger(value) && value > 0 ? value : fail(`Ongeldige ${label}.`));
export const text = (value, label) => (typeof value === "string" && value.trim()) || fail(`${label} is verplicht.`);
export const optional = (value) => (typeof value === "string" && value.trim()) || null;

// Spelers zonder contactgegevens (voor publieke routes)
export const playerName = { select: { id: true, firstName: true, lastName: true } };

export const matchInclude = {
  court: true,
  setResults: { orderBy: { setNumber: "asc" } },
  teams: {
    orderBy: { id: "asc" }, // volgorde bepaalt team1/team2 in de scores
    include: { team: { include: { player1: playerName, player2: playerName } } },
  },
};
