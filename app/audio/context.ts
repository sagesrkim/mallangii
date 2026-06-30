// 공용 AudioContext (squish / crack 등이 공유). 싱글톤.

let ctx: AudioContext | null = null;

export function getCtx(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
  }
  // autoplay 정책: 사용자 제스처(클릭) 시점에 깨움
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  return ctx;
}
