"use client";

import { useToyStore } from "../store";
import type { ToyMode } from "../store";

const OPTIONS: { value: ToyMode; emoji: string; title: string }[] = [
  { value: "mallang", emoji: "🫧", title: "말랑이" },
  { value: "wakppu", emoji: "🥚", title: "왁뿌볼" },
];

export function ModeToggle() {
  const mode = useToyStore((s) => s.mode);
  const setMode = useToyStore((s) => s.setMode);

  return (
    <div
      style={{
        position: "fixed",
        top: 18,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        gap: 4,
        padding: 4,
        borderRadius: 999,
        background: "rgba(255, 255, 255, 0.65)",
      }}
    >
      {OPTIONS.map((opt) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => setMode(opt.value)}
            title={opt.title}
            aria-label={opt.title}
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              border: "none",
              cursor: "pointer",
              fontSize: 22,
              lineHeight: 1,
              background: active ? "#3f4654" : "transparent",
              filter: active ? "none" : "grayscale(0.6) opacity(0.55)",
              transition: "background 0.15s, filter 0.15s",
            }}
          >
            {opt.emoji}
          </button>
        );
      })}
    </div>
  );
}
