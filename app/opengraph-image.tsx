import { ImageResponse } from "next/og";

export const alt =
  "Shubham Naik: Senior AI Engineer building production AI systems";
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
              fontSize: "22px",
              fontWeight: 600,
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
            Shubham Naik
          </div>
          <div
            style={{
              fontSize: "19px",
              color: "#D1D5DB",
            }}
          >
            Senior AI Engineer · Toast
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "66px",
              fontWeight: 600,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              maxWidth: "880px",
            }}
          >
            I build AI systems that hold up in production.
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#D1D5DB",
              lineHeight: 1.45,
              maxWidth: "860px",
            }}
          >
            Ads and Benchmarking at Toast. Previously SAP Labs on SAP Joule,
            co-inventing a patent-pending AST code-context retrieval engine.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            border: "1px solid rgba(255,255,255,0.14)",
            backgroundColor: "#111216",
          }}
        >
          {[
            { value: "95% vs. 65%", label: "AST retrieval completeness" },
            { value: "~60%", label: "Lower token cost per call" },
            { value: "2h → 15m", label: "Autonomous ads campaign setup" },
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
                  fontSize: "17px",
                  color: "#D1D5DB",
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
