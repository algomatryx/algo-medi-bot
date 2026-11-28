import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f766e" }}>
        <svg width="110" height="110" viewBox="0 0 64 64"><path fill="#fff" d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" /></svg>
      </div>
    ),
    size,
  );
}
