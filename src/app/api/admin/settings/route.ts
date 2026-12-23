import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import {
  fetchOfficialInstagramFollowerCount,
  getInstagramGraphCredentials,
} from "@/lib/instagramFollow";
import {
  fetchOfficialYoutubeChannelStats,
  getYoutubeCredentials,
  inspectYoutubeChannelPublic,
} from "@/lib/youtubeSubscribe";
import { buildBrandedEmailHtml, sendEmail } from "@/lib/mailer";
import { createAuditLog, getGlobalSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const s = await getGlobalSettings();
  const obj = s.toObject();

  return NextResponse.json({
    settings: {
      ...obj,
      smtpPassEncrypted: undefined,
      resendApiKeyEncrypted: undefined,
      smsApiKeyEncrypted: undefined,
      instagramGraphTokenEncrypted: undefined,
      youtubeApiKeyEncrypted: undefined,
      smartComboApiKeyEncrypted: undefined,
      hasSmtpPassword: Boolean(s.smtpPassEncrypted),
      hasResendApiKey: Boolean(s.resendApiKeyEncrypted || process.env.RESEND_API_KEY),
      hasInstagramGraphToken: Boolean(
        s.instagramGraphTokenEncrypted || process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN
      ),
      hasSmartComboApiKey: Boolean(
        s.smartComboApiKeyEncrypted ||
          process.env.RAPIDAPI_INSTAGRAM_KEY ||
          process.env.APIFY_API_TOKEN
      ),
      hasYoutubeApiKey: Boolean(
        s.youtubeApiKeyEncrypted ||
          process.env.YOUTUBE_API_KEY ||
          process.env.GOOGLE_API_KEY
      ),
      hasSmsApiKey: Boolean(
        s.smsApiKeyEncrypted ||
          process.env.FAST2SMS_API_KEY ||
          process.env.MSG91_AUTH_KEY ||
          process.env.TWILIO_AUTH_TOKEN
      ),
      razorpayEnvConfigured: Boolean(
        process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
      ),
      razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    },
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();

    if (body?.action === "test_email") {
      const settings = await getGlobalSettings();
      const targetEmail = String(body.testEmail || auth.ctx.user.email);
      const res = await sendEmail(
        {
          to: targetEmail,
          subject: `[${settings.siteName}] SMTP Configuration Test`,
          html: buildBrandedEmailHtml({
            siteName: settings.siteName,
            title: "SMTP Test Successful",
            greeting: `Hi ${auth.ctx.user.name},`,
            bodyHtml:
              "<p>Your SMTP email configuration is working properly.</p>",
          }),
        },
        { force: true }
      );

      if (!res.sent) {
        return NextResponse.json(
          { error: res.reason || "Failed to send test email" },
          { status: 400 }
        );
      }
      return NextResponse.json({
        message: `Test email sent to ${targetEmail}.`,
      });
    }

    if (body?.action === "test_instagram") {
      const settings = await getGlobalSettings();
      const savedCreds = getInstagramGraphCredentials(settings);
      const accessToken =
        typeof body.instagramGraphAccessToken === "string" &&
        body.instagramGraphAccessToken.trim()
          ? body.instagramGraphAccessToken.trim()
          : savedCreds.accessToken;
      const accountId =
        typeof body.instagramGraphAccountId === "string" &&
        body.instagramGraphAccountId.trim()
          ? body.instagramGraphAccountId.trim()
          : savedCreds.accountId;

      try {
        const result = await fetchOfficialInstagramFollowerCount({
          accessToken,
          accountId,
        });
        settings.instagramLastVerifiedFollowers = result.followersCount;
        settings.instagramLastFollowerSyncAt = new Date();
        await settings.save();

        return NextResponse.json({
          username: result.username,
          followersCount: result.followersCount,
          source: result.source,
          message: `Connected to @${result.username} (${result.followersCount.toLocaleString("en-IN")} followers via ${result.source}).`,
        });
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error
                ? err.message
                : "Instagram Graph API check failed.",
          },
          { status: 400 }
        );
      }
    }

    if (body?.action === "test_youtube") {
      const settings = await getGlobalSettings();
      const saved = getYoutubeCredentials(settings);
      const apiKey =
        typeof body.youtubeApiKey === "string" && body.youtubeApiKey.trim()
          ? body.youtubeApiKey.trim()
          : saved.apiKey;
      const channelUrl =
        typeof body.youtubeUrl === "string" && body.youtubeUrl.trim()
          ? body.youtubeUrl.trim()
          : saved.channelUrl;
      const channelId =
        typeof body.youtubeChannelId === "string" && body.youtubeChannelId.trim()
          ? body.youtubeChannelId.trim()
          : saved.channelId;

      try {
        if (apiKey) {
          const stats = await fetchOfficialYoutubeChannelStats({
            apiKey,
            channelId,
          });
          settings.youtubeChannelId = stats.channelId;
          settings.youtubeLastVerifiedSubscribers = stats.subscriberCount;
          settings.youtubeLastSubscriberSyncAt = new Date();
          await settings.save();
          return NextResponse.json({
            channelId: stats.channelId,
            title: stats.title,
            subscriberCount: stats.subscriberCount,
            message: `Connected to "${stats.title}" (${stats.subscriberCount.toLocaleString("en-IN")} subscribers via YouTube Data API v3).`,
          });
        }

        const pub = await inspectYoutubeChannelPublic(channelUrl);
        settings.youtubeChannelId = pub.channelId;
        settings.youtubeLastSubscriberSyncAt = new Date();
        await settings.save();
        return NextResponse.json({
          channelId: pub.channelId,
          title: pub.title,
          message: `Channel verified: "${pub.title}" (ID: ${pub.channelId}${pub.subscriberLabel ? ` · ${pub.subscriberLabel}` : ""}). OAuth subscription verification uses your Google OAuth app.`,
        });
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error
                ? err.message
                : "YouTube channel check failed.",
          },
          { status: 400 }
        );
      }
    }

    const settings = await getGlobalSettings();
    const allowedFields = [
      "siteName",
      "tagline",
      "supportEmail",
      "supportWhatsapp",
      "instagramUrl",
      "instagramFollowRewardEnabled",
      "instagramFollowRewardInr",
      "instagramGraphAccountId",
      "youtubeUrl",
      "youtubeChannelId",
      "youtubeSubscribeRewardEnabled",
      "youtubeSubscribeRewardInr",
      "youtubeVerificationMode",
      "announcementBanner",
      "maintenanceMode",
      "demoModeEnabled",
      "razorpayEnabled",
      "minDepositInr",
      "maxDepositInr",
      "depositFeePercent",
      "bonusPercentOnDeposit",
      "upiId",
      "qrLabel",
      "enabledPaymentMethods",
      "smtpHost",
      "smtpPort",
      "smtpUser",
      "smtpFrom",
      "resendFrom",
      "smsProvider",
      "smsSenderId",
      "emailNotificationsEnabled",
      "resellerApiEnabled",
      "defaultApiRateLimitPerMin",
      "referralCommissionPercent",
      "minReferralDepositInr",
      "lowBalanceThresholdInr",
    ] as const;

    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (settings as any)[key] = body[key];
      }
    }

    if (typeof body.smtpPassword === "string" && body.smtpPassword.trim()) {
      settings.smtpPassEncrypted = encryptSecret(body.smtpPassword.trim());
    }
    if (typeof body.resendApiKey === "string" && body.resendApiKey.trim()) {
      settings.resendApiKeyEncrypted = encryptSecret(body.resendApiKey.trim());
    }
    if (typeof body.smsApiKey === "string" && body.smsApiKey.trim()) {
      settings.smsApiKeyEncrypted = encryptSecret(body.smsApiKey.trim());
    }
    if (
      typeof body.instagramGraphAccessToken === "string" &&
      body.instagramGraphAccessToken.trim()
    ) {
      settings.instagramGraphTokenEncrypted = encryptSecret(
        body.instagramGraphAccessToken.trim()
      );
    }
    if (typeof body.youtubeApiKey === "string" && body.youtubeApiKey.trim()) {
      settings.youtubeApiKeyEncrypted = encryptSecret(body.youtubeApiKey.trim());
    }

    await settings.save();

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_SETTINGS_UPDATE",
      targetType: "AdminSetting",
      targetId: "global",
      details: {
        updatedKeys: Object.keys(body).filter(
          (k) =>
            k !== "smtpPassword" &&
            k !== "resendApiKey" &&
            k !== "smsApiKey" &&
            k !== "instagramGraphAccessToken" &&
            k !== "youtubeApiKey"
        ),
      },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({
      message: "Platform settings saved.",
      settings: {
        ...settings.toObject(),
        smtpPassEncrypted: undefined,
        resendApiKeyEncrypted: undefined,
        smsApiKeyEncrypted: undefined,
        instagramGraphTokenEncrypted: undefined,
        youtubeApiKeyEncrypted: undefined,
        smartComboApiKeyEncrypted: undefined,
        hasSmtpPassword: Boolean(settings.smtpPassEncrypted),
        hasResendApiKey: Boolean(
          settings.resendApiKeyEncrypted || process.env.RESEND_API_KEY
        ),
        hasInstagramGraphToken: Boolean(
          settings.instagramGraphTokenEncrypted ||
            process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN
        ),
        hasSmartComboApiKey: Boolean(
          settings.smartComboApiKeyEncrypted ||
            process.env.RAPIDAPI_INSTAGRAM_KEY ||
            process.env.APIFY_API_TOKEN
        ),
        hasYoutubeApiKey: Boolean(
          settings.youtubeApiKeyEncrypted ||
            process.env.YOUTUBE_API_KEY ||
            process.env.GOOGLE_API_KEY
        ),
        hasSmsApiKey: Boolean(
          settings.smsApiKeyEncrypted ||
            process.env.FAST2SMS_API_KEY ||
            process.env.MSG91_AUTH_KEY ||
            process.env.TWILIO_AUTH_TOKEN
        ),
      },
    });
  } catch (err) {
    console.error("[Admin:Settings:PUT]", err);
    return NextResponse.json(
      { error: "Unable to save platform settings." },
      { status: 500 }
    );
  }
}
