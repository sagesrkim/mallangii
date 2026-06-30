"use client";

import { useToyStore } from "../store";

// 말랑이 점도 조절 슬라이더 (말랑이 모드에서만)
export function ViscositySlider() {
  const mode = useToyStore((s) => s.mode);
  const visc = useToyStore((s) => s.slimeViscosity);
  const setVisc = useToyStore((s) => s.setSlimeViscosity);

  if (mode !== "mallang") return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 18,
        right: 20,
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 12px",
        borderRadius: 999,
        background: "rgba(255, 255, 255, 0.6)",
        fontFamily: "system-ui, sans-serif",
        fontSize: 12,
        fontWeight: 600,
        color: "#5a6173",
        userSelect: "none",
      }}
    >
      <span>🫧 쫀득함</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={visc}
        onChange={(e) => setVisc(parseFloat(e.target.value))}
        style={{ width: 90, accentColor: "#2fbf98" }}
      />
    </div>
  );
}
