// 왁뿌볼 속살(분홍 말랑이) 소리: "도잉~" 스프링(boing).

import { getCtx } from "./context";

export function playBoing(): void {
  const ac = getCtx();
  const now = ac.currentTime;
  const dur = 0.35;
  const base = 380 + Math.random() * 120;

  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base * 1.6, now);
  osc.frequency.exponentialRampToValueAtTime(base * 0.6, now + dur);

  const lfo = ac.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 16 + Math.random() * 6;
  const lfoGain = ac.createGain();
  lfoGain.gain.setValueAtTime(130, now);
  lfoGain.gain.exponentialRampToValueAtTime(5, now + dur);
  lfo.connect(lfoGain).connect(osc.frequency);

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.3, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur);
  lfo.start(now);
  lfo.stop(now + dur);
}
