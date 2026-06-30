// 말랑이를 늘렸다 놓을 때 "찰싹" — 젖은 표면 때리는 느낌.
// 날카로운 노이즈 임펄스(짜악) + 저역 "탁"(무게감). intensity(0~1)에 비례.

import { getCtx } from "./context";

export function playSnap(intensity: number): void {
  const ac = getCtx();
  const now = ac.currentTime;
  const v = Math.min(Math.max(intensity, 0), 1);

  // 1) 찰싹 — 강한 노이즈 임펄스
  const dur = 0.06;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    d[i] = (Math.random() * 2 - 1) * (1 - t) * (1 - t); // 빠른 decay
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2200; // 날카로운 "짜악"
  bp.Q.value = 0.8;
  const ng = ac.createGain();
  ng.gain.value = 0.45 + v * 0.55;
  src.connect(bp).connect(ng).connect(ac.destination);
  src.start(now);

  // 2) 저역 "탁" — 때리는 무게감
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(85, now + 0.06);
  const og = ac.createGain();
  og.gain.setValueAtTime(0.0001, now);
  og.gain.exponentialRampToValueAtTime(0.2 + v * 0.25, now + 0.005);
  og.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  osc.connect(og).connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}
