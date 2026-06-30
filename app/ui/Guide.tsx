"use client";

import { useToyStore } from "../store";

// 모드별 조작 가이드 (우하단, 이모지 중심). pointerEvents:none.
const HINTS = {
  mallang: [
    { e: "👆", t: "콕 누르기" },
    { e: "🖐️", t: "잡고 늘리기" },
  ],
  wakppu: [
    { e: "👆", t: "눌러 깨기" },
    { e: "🧊", t: "다 깨면 얼리기" },
  ],
} as const;

export function Guide() {
  const mode = useToyStore((s) => s.mode);
  const hints = HINTS[mode];

  return (
    <div
      style={{
        position: "fixed",
        right: 22,
        bottom: 22,
        display: "flex",
        gap: 20,
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      {hints.map((h) => (
        <div
          key={h.t}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 5,
          }}
        >
          <span style={{ fontSize: 24, lineHeight: 1 }}>{h.e}</span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.02em",
              color: "#5a6173",
              fontFamily: "system-ui, sans-serif",
              whiteSpace: "nowrap",
            }}
          >
            {h.t}
          </span>
        </div>
      ))}
    </div>
  );
}
