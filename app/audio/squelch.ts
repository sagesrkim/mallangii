// 왁뿌볼: 깨진 뒤 드러난 속살(슬라임)을 누를 때 젖은 "질척" 소리.
// 저역 wobble(점성) + 습한 저역 노이즈(젖은 표면).

import { getCtx } from "./context";

export function playSquelch(): void {
  const ac = getCtx();
  const now = ac.currentTime;
  const dur = 0.22;

  // 젖은 저역 (wobble = 점성)
  const osc = ac.createOscillator();
  osc.type = "sine";
  const base = 120 + Math.random() * 50;
  osc.frequency.setValueAtTime(base, now);
  osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + dur);

  const lfo = ac.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 22 + Math.random() * 10;
  const lfoG = ac.createGain();
  lfoG.gain.value = 35;
  lfo.connect(lfoG).connect(osc.frequency);

  const og = ac.createGain();
  og.gain.setValueAtTime(0.0001, now);
  og.gain.exponentialRampToValueAtTime(0.3, now + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(og).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur);
  lfo.start(now);
  lfo.stop(now + dur);

  // 습한 표면 노이즈 (젖은 질척)
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t);
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 700;
  const ng = ac.createGain();
  ng.gain.value = 0.12;
  src.connect(lp).connect(ng).connect(ac.destination);
  src.start(now);
}
