import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, getAuth } from "@/lib/auth/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/spisebordet")) return NextResponse.next();

  const login = new URL("/login", request.url);
  login.searchParams.set("next", pathname);
  if (!authConfigured()) return NextResponse.redirect(login);

  const response = await getAuth().middleware({ loginUrl: "/login" })(request);
  const location = response.headers.get("location");
  if (!location) return response;

  const target = new URL(location, request.url);
  if (target.pathname !== "/login") return response;
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/spisebordet", "/spisebordet/:path*", "/login"],
};
