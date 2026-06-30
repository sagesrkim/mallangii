"use client";

import { useEffect, useState } from "react";

// "소리를 켜고 눌러보세요" 힌트. 첫 클릭(오디오가 깨어나는 시점) 후 자동으로 사라짐.
export function SoundHint() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const hide = () => setShow(false);
    window.addEventListener("pointerdown", hide, { once: true });
    return () => window.removeEventListener("pointerdown", hide);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        bottom: 44,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        alignItems: "center",
        gap: 6,
        fontSize: 13,
        color: "#6a7180",
        fontFamily: "system-ui, sans-serif",
        whiteSpace: "nowrap",
        opacity: show ? 1 : 0,
        transition: "opacity 0.6s ease",
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      🔊 소리를 켜고 눌러보세요
    </div>
  );
}
