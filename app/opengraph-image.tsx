import { ImageResponse } from "next/og";

export const alt =
  "Shubham Naik — Senior AI Engineer | Production AI Systems & 0-to-1 Engineering";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#070709",
          color: "#F4F4F6",
          padding: "64px 72px",
          border: "1px solid rgba(255,255,255,0.1)",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(255,255,255,0.12)",
            paddingBottom: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "18px",
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#F4F4F6",
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: "#C85A17",
              }}
            />
            SHUBHAM NAIK
          </div>
          <div
            style={{
              fontSize: "16px",
              letterSpacing: "0.14em",
              color: "#A1A6B3",
              textTransform: "uppercase",
            }}
          >
            SENIOR AI ENGINEER · TOAST / EX-SAP LABS
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              maxWidth: "920px",
            }}
          >
            Production AI systems engineered for deterministic scale.
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#A1A6B3",
              lineHeight: 1.45,
              maxWidth: "820px",
            }}
          >
            0-to-1 AI product delivery & patent-pending deterministic
            code-context retrieval for SAP Joule.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            border: "1px solid rgba(255,255,255,0.12)",
            backgroundColor: "#111216",
          }}
        >
          {[
            { value: "95% vs. 65%", label: "Retrieval Completeness" },
            { value: "~60%", label: "Token Cost Reduction" },
            { value: "0 → 1", label: "Enterprise AI Delivery" },
          ].map((item, idx) => (
            <div
              key={item.value}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "24px 28px",
                borderLeft:
                  idx > 0 ? "1px solid rgba(255,255,255,0.12)" : "none",
              }}
            >
              <div
                style={{
                  fontSize: "34px",
                  fontWeight: 600,
                  color: "#F4F4F6",
                  marginBottom: "6px",
                }}
              >
                {item.value}
              </div>
              <div
                style={{
                  fontSize: "15px",
                  color: "#A1A6B3",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                }}
              >
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
