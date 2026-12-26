import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

// Deze routes gebruikt de publieke resultatenpagina (alleen lezen)
const PUBLIC_GET = ["/api/tournaments", "/api/poules", "/api/courts"];

export async function middleware(req) {
  const { pathname } = req.nextUrl;

  // Inloggen/sessie; /api/auth/register controleert zelf de rechten
  if (pathname.startsWith("/api/auth/")) return NextResponse.next();

  if (["GET", "HEAD"].includes(req.method) && PUBLIC_GET.includes(pathname)) {
    return NextResponse.next();
  }

  const token = await getToken({ req });
  const isApi = pathname.startsWith("/api/");

  if (token?.roleId === 1) return NextResponse.next();

  if (isApi) {
    return NextResponse.json(
      { error: token ? "Forbidden" : "Niet ingelogd" },
      { status: token ? 403 : 401 }
    );
  }
  return NextResponse.redirect(new URL("/auth/login", req.url));
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
