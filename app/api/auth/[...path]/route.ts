import { authConfigured, getAuth } from "@/lib/auth/server";

type AuthContext = { params: Promise<{ path: string[] }> };

function unavailable() {
  return Response.json({ error: "Neon Auth is not configured" }, { status: 503 });
}

export async function GET(request: Request, context: AuthContext) {
  if (!authConfigured()) return unavailable();
  return getAuth().handler().GET(request, context);
}

export async function POST(request: Request, context: AuthContext) {
  if (!authConfigured()) return unavailable();
  return getAuth().handler().POST(request, context);
}

export async function PUT(request: Request, context: AuthContext) {
  if (!authConfigured()) return unavailable();
  return getAuth().handler().PUT(request, context);
}

export async function PATCH(request: Request, context: AuthContext) {
  if (!authConfigured()) return unavailable();
  return getAuth().handler().PATCH(request, context);
}

export async function DELETE(request: Request, context: AuthContext) {
  if (!authConfigured()) return unavailable();
  return getAuth().handler().DELETE(request, context);
}
