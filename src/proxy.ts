import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/server/auth/constants";
import { verifySessionToken } from "@/server/auth/session-token";

const NO_STORE = "private, no-store";

function withNoStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", NO_STORE);
  return response;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isLogin = path === "/login";
  const isApi = path.startsWith("/api/");
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session && isApi) {
    return withNoStore(NextResponse.json({ error: "unauthorized" }, { status: 401 }));
  }
  if (!session && !isLogin) {
    return withNoStore(NextResponse.redirect(new URL("/login", request.url)));
  }
  if (session && isLogin) {
    return withNoStore(NextResponse.redirect(new URL("/pacing", request.url)));
  }
  return withNoStore(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
