// Uitnodigingslink: e-mailadres en vervaldatum, ondertekend met NEXTAUTH_SECRET (niets in de database).
// Eenmalig te gebruiken omdat er per e-mailadres maar één account kan zijn.
import { createHmac, timingSafeEqual } from "node:crypto";

export const INVITE_DAYS = 7;

const sign = (data, secret) => createHmac("sha256", secret).update(`invite:${data}`).digest("base64url");

export function createInvite(email, secret, now = Date.now()) {
  const data = Buffer.from(JSON.stringify({ email, expires: now + INVITE_DAYS * 86400000 })).toString("base64url");
  return `${data}.${sign(data, secret)}`;
}

// Geeft het e-mailadres terug, of null als de link niet klopt of verlopen is
export function readInvite(token, secret, now = Date.now()) {
  if (typeof token !== "string" || !secret) return null;
  const [data, signature] = token.split(".");
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data, secret));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const { email, expires } = JSON.parse(Buffer.from(data, "base64url").toString());
  return expires > now ? email : null;
}
