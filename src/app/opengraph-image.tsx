import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

function getLogoDataUri(): string | null {
  try {
    const buf = fs.readFileSync(path.join(process.cwd(), "public", "logo.png"));
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export default function OpenGraphImage() {
  const logoSrc = getLogoDataUri();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(145deg, #020b24 0%, #061c4a 55%, #0047c2 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          {logoSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logoSrc}
              alt="IND SMM"
              width={84}
              height={84}
              style={{ borderRadius: "999px" }}
            />
          ) : null}
          <div
            style={{
              background: "linear-gradient(135deg, #facc15 0%, #f59e0b 100%)",
              color: "#020b24",
              padding: "12px 26px",
              borderRadius: "16px",
              fontSize: "28px",
              fontWeight: 900,
              letterSpacing: "0.06em",
            }}
          >
            IND SMM
          </div>
          <div
            style={{
              background: "rgba(0, 119, 255, 0.28)",
              border: "1px solid rgba(56, 189, 248, 0.5)",
              padding: "10px 22px",
              borderRadius: "999px",
              fontSize: "20px",
              fontWeight: 700,
              color: "#e0f2fe",
            }}
          >
            India&apos;s Social Media Growth Partner
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "52px",
              fontWeight: 900,
              lineHeight: 1.1,
              maxWidth: "980px",
            }}
          >
            SMM Panel India: Rs.1 Main IG Provider • 10rs Free | IND SMM
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#bae6fd",
              maxWidth: "960px",
            }}
          >
            Starting Rs.1 • Genuine Profile Quality • 10rs Free for New User • Instant UPI &amp; API v2
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "22px",
            color: "#fde047",
            borderTop: "1px solid rgba(56, 189, 248, 0.3)",
            paddingTop: "24px",
            fontWeight: 700,
          }}
        >
          <span>indsmm.shop</span>
          <span>Instagram • YouTube • Telegram • Facebook • WhatsApp • Reseller API</span>
        </div>
      </div>
    ),
    size
  );
}
