import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, setSessionCookie } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { getGlobalSettings } from "@/lib/settings";
import { Notification } from "@/models";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  notificationPreferences: z
    .object({
      emailOrders: z.boolean(),
      emailTransactions: z.boolean(),
      emailLowBalance: z.boolean(),
    })
    .optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUser({ slidingRefresh: true });
  if (!auth.ok) {
    if (req.nextUrl.searchParams.get("soft") === "1") {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }
    return auth.response;
  }

  const { user, wallet } = auth.ctx;
  const [unreadNotifications, settings] = await Promise.all([
    Notification.countDocuments({ userId: user._id, isRead: false }),
    getGlobalSettings(),
  ]);

  return NextResponse.json({
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      phoneVerified: Boolean(user.phoneVerified),
      avatarUrl: user.avatarUrl || "",
      hasGoogleLinked: Boolean(user.googleId),
      role: user.role,
      isVerified: user.isVerified,
      referralCode: user.referralCode,
      hasPassword: Boolean(user.passwordHash),
      notificationPreferences: user.notificationPreferences,
      createdAt: user.createdAt,
    },
    wallet: {
      balance: wallet.balance,
      currency: wallet.currency,
      totalDeposited: wallet.totalDeposited,
      totalSpent: wallet.totalSpent,
      totalRefunded: wallet.totalRefunded,
    },
    unreadNotifications,
    siteName: settings.siteName,
    lowBalanceThresholdInr: settings.lowBalanceThresholdInr,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const { user } = auth.ctx;
    const { name, notificationPreferences, currentPassword, newPassword } =
      parsed.data;

    if (name) {
      user.name = name;
    }

    if (notificationPreferences) {
      user.notificationPreferences = notificationPreferences;
    }

    if (newPassword) {
      if (user.passwordHash) {
        if (!currentPassword) {
          return NextResponse.json(
            { error: "Current password is required to set a new password." },
            { status: 400 }
          );
        }
        const ok = await verifyPassword(currentPassword, user.passwordHash);
        if (!ok) {
          return NextResponse.json(
            { error: "Current password is incorrect." },
            { status: 400 }
          );
        }
      }
      user.passwordHash = await hashPassword(newPassword);
      user.sessionVersion = (user.sessionVersion ?? 1) + 1;
      await user.save();
      await setSessionCookie(user);
    } else {
      await user.save();
    }

    return NextResponse.json({
      message: "Account settings updated successfully.",
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        phoneVerified: Boolean(user.phoneVerified),
        role: user.role,
        isVerified: user.isVerified,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (err) {
    console.error("[Auth:Me:PATCH]", err);
    return NextResponse.json(
      { error: "Failed to update account settings." },
      { status: 500 }
    );
  }
}
