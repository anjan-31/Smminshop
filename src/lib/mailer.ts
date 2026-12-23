import nodemailer from "nodemailer";
import { decryptSecret } from "./crypto";
import { getGlobalSettings } from "./settings";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

async function resolveMailConfig() {
  let dbHost = "";
  let dbPort = 587;
  let dbUser = "";
  let dbPass = "";
  let dbFrom = "";
  let dbResendKey = "";
  let dbResendFrom = "";
  let siteName = process.env.NEXT_PUBLIC_SITE_NAME || "IndSmm Panel";
  let notificationsEnabled = true;

  try {
    const settings = await getGlobalSettings();
    siteName = settings.siteName || siteName;
    notificationsEnabled = settings.emailNotificationsEnabled;

    if (settings.resendApiKeyEncrypted) {
      dbResendKey = decryptSecret(settings.resendApiKeyEncrypted);
    }
    if (settings.resendFrom) {
      dbResendFrom = settings.resendFrom;
    }

    if (settings.smtpHost && settings.smtpUser && settings.smtpPassEncrypted) {
      dbHost = settings.smtpHost;
      dbPort = settings.smtpPort || 587;
      dbUser = settings.smtpUser;
      dbPass = decryptSecret(settings.smtpPassEncrypted);
      dbFrom = settings.smtpFrom || settings.smtpUser;
    }
  } catch {
    // Fallback to env vars if DB settings are unavailable
  }

  const resendApiKey = dbResendKey || process.env.RESEND_API_KEY?.trim() || "";
  const resendFrom =
    dbResendFrom ||
    process.env.RESEND_FROM?.trim() ||
    `${siteName} <onboarding@resend.dev>`;

  const host = dbHost || process.env.SMTP_HOST?.trim() || "";
  const port = dbHost ? dbPort : Number(process.env.SMTP_PORT || 587);
  const user = dbUser || process.env.SMTP_USER?.trim() || "";
  const pass = dbPass || process.env.SMTP_PASS?.trim() || "";
  const smtpFrom =
    dbFrom ||
    process.env.SMTP_FROM?.trim() ||
    (user ? `${siteName} <${user}>` : "");

  return {
    resendConfigured: Boolean(resendApiKey),
    resendApiKey,
    resendFrom,
    smtpConfigured: Boolean(host && user && pass),
    notificationsEnabled,
    host,
    port,
    user,
    pass,
    smtpFrom,
    siteName,
  };
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: params.from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.text ? { text: params.text } : {}),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        data?.message || data?.error || `Resend HTTP ${res.status}`;
      console.error("[Mailer:Resend] Error:", msg);
      return { sent: false, reason: String(msg) };
    }
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Resend request failed";
    console.error("[Mailer:Resend] Exception:", msg);
    return { sent: false, reason: msg };
  }
}

export async function sendEmail(
  options: EmailOptions,
  optionsCfg?: { force?: boolean }
): Promise<{ sent: boolean; reason?: string }> {
  const cfg = await resolveMailConfig();

  if (!optionsCfg?.force && !cfg.notificationsEnabled) {
    return { sent: false, reason: "Email notifications are disabled by admin" };
  }

  // Priority 1: SMTP via Nodemailer when explicitly configured (e.g. Brevo SMTP relay)
  if (cfg.smtpConfigured) {
    try {
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.port === 465,
        auth: {
          user: cfg.user,
          pass: cfg.pass,
        },
      });

      await transporter.sendMail({
        from: cfg.smtpFrom,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });

      return { sent: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to send email";
      console.error("[Mailer:SMTP] Error sending email:", msg);
      if (!cfg.resendConfigured) {
        return { sent: false, reason: msg };
      }
    }
  }

  // Priority 2: Resend API
  if (cfg.resendConfigured) {
    return sendViaResend({
      apiKey: cfg.resendApiKey,
      from: cfg.resendFrom,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  }

  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[Mailer:Not-Configured] To=${options.to} | Subject=${options.subject}`
    );
  }
  return { sent: false, reason: "Email provider credentials not configured" };
}

export function buildBrandedEmailHtml(params: {
  siteName: string;
  title: string;
  greeting: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:28px 0;">
          <a href="${params.ctaUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#2563eb);color:#ffffff;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:10px;">
            ${params.ctaLabel}
          </a>
        </p>`
      : "";

  return `
  <div style="font-family:Inter,Arial,sans-serif;background:#f8fafc;padding:32px 16px;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#4f46e5,#2563eb);padding:20px 28px;color:#ffffff;">
        <div style="font-size:18px;font-weight:700;">${params.siteName}</div>
        <div style="font-size:13px;opacity:0.9;margin-top:2px;">${params.title}</div>
      </div>
      <div style="padding:28px;">
        <p style="margin:0 0 14px;font-size:15px;">${params.greeting}</p>
        <div style="font-size:14px;line-height:1.6;color:#334155;">${params.bodyHtml}</div>
        ${ctaBlock}
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />
        <p style="margin:0;font-size:12px;color:#64748b;">
          ${params.footerNote || "If you did not trigger this activity, please contact support immediately."}
        </p>
      </div>
    </div>
  </div>`;
}
