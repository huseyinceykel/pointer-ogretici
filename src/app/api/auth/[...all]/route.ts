import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

function unavailable() {
  return Response.json({ message: "Veritabanı henüz yapılandırılmadı." }, { status: 503 });
}

export async function GET(req: Request) {
  const auth = getAuth();
  if (!auth) return unavailable();
  return toNextJsHandler(auth).GET(req);
}

export async function POST(req: Request) {
  const auth = getAuth();
  if (!auth) return unavailable();
  return toNextJsHandler(auth).POST(req);
}
