"use client";

import { useToyStore } from "../store";
import { playFreeze } from "../audio/freeze";
import { playFire } from "../audio/fire";

// 왁뿌볼 모드 전환: 🧊 얼음(왁스 부시기) / 🔥 불(속살 말랑이)
export function ResetButton() {
  const mode = useToyStore((s) => s.mode);
  const wakSub = useToyStore((s) => s.wakSub);
  const setWakSub = useToyStore((s) => s.setWakSub);
  const resetWak = useToyStore((s) => s.resetWak);

  if (mode !== "wakppu") return null;

  const btn = (active: boolean): React.CSSProperties => ({
    width: 42,
    height: 42,
    borderRadius: 999,
    border: "none",
    cursor: "pointer",
    fontSize: 20,
    lineHeight: 1,
    background: active ? "#3f4654" : "rgba(255, 255, 255, 0.6)",
    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.12)",
    filter: active ? "none" : "grayscale(0.4) opacity(0.7)",
    transition: "background 0.15s, filter 0.15s",
  });

  return (
    <div
      style={{
        position: "fixed",
        top: 18,
        right: 20,
        display: "flex",
        gap: 8,
      }}
    >
      <button
        title="얼음 — 왁스 부시기"
        aria-label="얼음 — 왁스 부시기"
        style={btn(wakSub === "wax")}
        onClick={() => {
          setWakSub("wax");
          resetWak();
          playFreeze();
        }}
      >
        🧊
      </button>
      <button
        title="불 — 속살 말랑이"
        aria-label="불 — 속살 말랑이"
        style={btn(wakSub === "jelly")}
        onClick={() => {
          setWakSub("jelly");
          playFire();
        }}
      >
        🔥
      </button>
    </div>
  );
}
