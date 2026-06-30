// 초록 말랑이 소리: "도잉~" 스프링(boing) + 메밀베개 "사그락"(아주 작게).

import { getCtx } from "./context";

export function playSquish(): void {
  const ac = getCtx();
  const now = ac.currentTime;

  // 1) 도잉 (boing)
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

  // 2) 메밀베개 사그락 (아주 작게)
  const ndur = 0.2;
  const length = Math.max(1, Math.floor(ac.sampleRate * ndur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const t = i / length;
    data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2600 + Math.random() * 900;
  bp.Q.value = 0.4;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 5000;
  const ng = ac.createGain();
  ng.gain.value = 0.07; // 메밀은 아주 작게
  src.connect(bp).connect(lp).connect(ng).connect(ac.destination);
  src.start(now);
}
