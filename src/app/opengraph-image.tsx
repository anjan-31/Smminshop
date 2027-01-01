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
            "linear-gradient(145deg, #100D1C 0%, #191629 55%, #3B1D7A 100%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
          }}
        >
          {logoSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logoSrc}
              alt="SM-MIN"
              width={88}
              height={88}
              style={{ borderRadius: "9999px", border: "2px solid rgba(167,139,250,0.5)" }}
            />
          ) : null}
          <div
            style={{
              background: "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
              color: "#F8FAFC",
              padding: "12px 26px",
              borderRadius: "16px",
              fontSize: "28px",
              fontWeight: 900,
              letterSpacing: "0.06em",
            }}
          >
            SM-MIN
          </div>
          <div
            style={{
              background: "rgba(16, 185, 129, 0.16)",
              border: "1px solid rgba(16, 185, 129, 0.45)",
              padding: "10px 22px",
              borderRadius: "999px",
              fontSize: "20px",
              fontWeight: 700,
              color: "#34D399",
            }}
          >
            India&apos;s Affordable SMM Panel
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "52px",
              fontWeight: 900,
              lineHeight: 1.12,
              maxWidth: "1000px",
              color: "#F8FAFC",
            }}
          >
            SMMIN – India&apos;s #1 Cheap SMM Panel | Lowest Price Guaranteed
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#DDD6FE",
              maxWidth: "980px",
            }}
          >
            Buy Instagram Followers, Likes, Views, YouTube Subscribers &amp; Telegram Members · Instant UPI &amp; API v2
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "22px",
            color: "#A78BFA",
            borderTop: "1px solid rgba(167, 139, 250, 0.3)",
            paddingTop: "24px",
            fontWeight: 700,
          }}
        >
          <span>www.smmin.shop</span>
          <span>Instagram · YouTube · Telegram · Facebook · TikTok · Spotify</span>
        </div>
      </div>
    ),
    size
  );
}
