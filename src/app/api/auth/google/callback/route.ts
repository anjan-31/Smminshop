import { NextRequest } from "next/server";
import { handleGoogleOAuthCallback } from "@/lib/googleOAuth";

export async function GET(req: NextRequest) {
  return handleGoogleOAuthCallback(req);
}
