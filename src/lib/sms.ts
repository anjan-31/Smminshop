import { decryptSecret } from "./crypto";
import { getGlobalSettings } from "./settings";

/**
 * Normalizes Indian 10-digit numbers (e.g. 9876543210, 09876543210, 919876543210)
 * or international E.164 numbers (+14155551234) into clean E.164 format.
 */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (!hasPlus) {
    // 10-digit Indian mobile number starting with 6-9
    if (/^[6-9]\d{9}$/.test(digits)) {
      return `+91${digits}`;
    }
    // 0-prefixed 11-digit Indian number
    if (/^0[6-9]\d{9}$/.test(digits)) {
      return `+91${digits.slice(1)}`;
    }
    // 91-prefixed 12-digit Indian number
    if (/^91[6-9]\d{9}$/.test(digits)) {
      return `+${digits}`;
    }
  }

  // Standard E.164 length check (8 to 15 digits)
  if (/^\d{8,15}$/.test(digits)) {
    return `+${digits}`;
  }

  return null;
}

export function maskPhone(phone: string): string {
  if (phone.length < 6) return phone;
  return `${phone.slice(0, 4)}••••${phone.slice(-3)}`;
}

async function resolveSmsConfig() {
  let dbProvider = "";
  let dbKey = "";
  let dbSender = "";
  let siteName = process.env.NEXT_PUBLIC_SITE_NAME || "IndSmm Panel";

  try {
    const s = await getGlobalSettings();
    siteName = s.siteName || siteName;
    if (s.smsProvider) dbProvider = s.smsProvider;
    if (s.smsApiKeyEncrypted) dbKey = decryptSecret(s.smsApiKeyEncrypted);
    if (s.smsSenderId) dbSender = s.smsSenderId;
  } catch {
    // Fallback to env vars
  }

  const provider = (
    dbProvider ||
    process.env.SMS_PROVIDER ||
    "fast2sms"
  ).toLowerCase();

  return {
    provider,
    siteName,
    fast2smsKey: dbKey || process.env.FAST2SMS_API_KEY?.trim() || "",
    msg91Key: dbKey || process.env.MSG91_AUTH_KEY?.trim() || "",
    msg91TemplateId: dbSender || process.env.MSG91_TEMPLATE_ID?.trim() || "",
    twilioSid: process.env.TWILIO_ACCOUNT_SID?.trim() || "",
    twilioToken: dbKey || process.env.TWILIO_AUTH_TOKEN?.trim() || "",
    twilioFrom: dbSender || process.env.TWILIO_FROM?.trim() || "",
  };
}

export async function sendPhoneOtpSms(params: {
  phone: string;
  otp: string;
}): Promise<{ sent: boolean; devOtp?: string; reason?: string }> {
  const cfg = await resolveSmsConfig();
  const digits10 = params.phone.replace(/^\+91/, "").replace(/\D/g, "");

  // 1. Fast2SMS (Popular Indian OTP Gateway)
  if (cfg.provider === "fast2sms" && cfg.fast2smsKey) {
    try {
      const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: cfg.fast2smsKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "otp",
          variables_values: params.otp,
          numbers: digits10,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.return !== false) {
        return { sent: true };
      }
      return {
        sent: false,
        reason: data?.message?.[0] || data?.message || "Fast2SMS error",
      };
    } catch (err) {
      return {
        sent: false,
        reason: err instanceof Error ? err.message : "Fast2SMS request failed",
      };
    }
  }

  // 2. MSG91
  if (cfg.provider === "msg91" && cfg.msg91Key && cfg.msg91TemplateId) {
    try {
      const res = await fetch(
        `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(
          cfg.msg91TemplateId
        )}&mobile=${encodeURIComponent(params.phone.replace("+", ""))}&otp=${encodeURIComponent(
          params.otp
        )}`,
        {
          method: "POST",
          headers: {
            authkey: cfg.msg91Key,
            "Content-Type": "application/json",
          },
        }
      );
      if (res.ok) return { sent: true };
      const data = await res.json().catch(() => ({}));
      return { sent: false, reason: data?.message || "MSG91 OTP failed" };
    } catch (err) {
      return {
        sent: false,
        reason: err instanceof Error ? err.message : "MSG91 request failed",
      };
    }
  }

  // 3. Twilio
  if (
    cfg.provider === "twilio" &&
    cfg.twilioSid &&
    cfg.twilioToken &&
    cfg.twilioFrom
  ) {
    try {
      const auth = Buffer.from(`${cfg.twilioSid}:${cfg.twilioToken}`).toString(
        "base64"
      );
      const body = new URLSearchParams({
        To: params.phone,
        From: cfg.twilioFrom,
        Body: `Your ${cfg.siteName} verification OTP is ${params.otp}. Valid for 10 minutes.`,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${cfg.twilioSid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        }
      );
      if (res.ok) return { sent: true };
      const data = await res.json().catch(() => ({}));
      return { sent: false, reason: data?.message || "Twilio SMS failed" };
    } catch (err) {
      return {
        sent: false,
        reason: err instanceof Error ? err.message : "Twilio request failed",
      };
    }
  }

  // No SMS Gateway Configured
  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[SMS-OTP:DEV] Phone=${params.phone} | OTP=${params.otp} (configure FAST2SMS_API_KEY / MSG91 / TWILIO for live SMS)`
    );
    return {
      sent: false,
      devOtp: params.otp,
      reason: "SMS gateway not configured (local dev OTP preview active)",
    };
  }

  return {
    sent: false,
    reason:
      "SMS OTP gateway is not configured on the server. Set FAST2SMS_API_KEY, MSG91_AUTH_KEY, or TWILIO credentials.",
  };
}
