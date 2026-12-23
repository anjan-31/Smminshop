import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { User } from "@/models";

export async function POST() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  await User.updateOne(
    { _id: auth.ctx.user._id },
    { $set: { youtubeSubscribePopupDismissed: true } }
  );

  return NextResponse.json({ dismissed: true });
}
