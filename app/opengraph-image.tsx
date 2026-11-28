import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = site.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center",
          padding: 80, background: "linear-gradient(135deg, #0b3b37 0%, #0f766e 100%)", color: "#fff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 96, height: 96, borderRadius: 22, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="64" height="64" viewBox="0 0 64 64"><path fill="#0f766e" d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" /></svg>
          </div>
          <div style={{ fontSize: 64, fontWeight: 700 }}>{`${site.name}`}</div>
        </div>
        <div style={{ fontSize: 52, fontWeight: 700, marginTop: 48, lineHeight: 1.15 }}>AI Medical Chatbot for Your Health Questions</div>
        <div style={{ fontSize: 30, marginTop: 24, opacity: 0.85 }}>{site.shortDescription}</div>
        <div style={{ fontSize: 24, marginTop: "auto", opacity: 0.7 }}>
          {`Made with ❤ by ${site.builder.name} · Concept by ${site.concept.name}`}
        </div>
      </div>
    ),
    size,
  );
}
