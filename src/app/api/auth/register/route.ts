import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Phone OTP verification is required before account creation. Please use /api/auth/register/send-otp followed by /api/auth/register/verify-otp.",
    },
    { status: 400 }
  );
}
