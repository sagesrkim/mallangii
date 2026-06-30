// 하단 중앙 크레딧.
export function Credit() {
  return (
    <div
      style={{
        position: "fixed",
        bottom: 14,
        left: "50%",
        transform: "translateX(-50%)",
        fontSize: 12,
        letterSpacing: "0.04em",
        color: "#8b91a0",
        fontFamily: "system-ui, sans-serif",
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      made by Rosy
    </div>
  );
}
