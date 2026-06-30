// "다시 굳히기" 소리: 얼음이 "쩍" 하고 어는 느낌.
// 날카로운 크랙 임펄스 + 어는 청량 꼬리 + 서리 반짝.

import { getCtx } from "./context";

export function playFreeze(): void {
  const ac = getCtx();
  const now = ac.currentTime;

  // 1) "쩍" — 날카로운 크랙 임펄스
  const clen = Math.max(1, Math.floor(ac.sampleRate * 0.07));
  const cbuf = ac.createBuffer(1, clen, ac.sampleRate);
  const cd = cbuf.getChannelData(0);
  for (let i = 0; i < clen; i++) {
    const t = i / clen;
    cd[i] = (Math.random() * 2 - 1) * (1 - t) * (1 - t);
  }
  const csrc = ac.createBufferSource();
  csrc.buffer = cbuf;
  const chp = ac.createBiquadFilter();
  chp.type = "highpass";
  chp.frequency.value = 2500;
  const cg = ac.createGain();
  cg.gain.value = 0.6;
  csrc.connect(chp).connect(cg).connect(ac.destination);
  csrc.start(now);

  // 2) 어는 청량 꼬리 (상승 톤)
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(500, now + 0.02);
  osc.frequency.exponentialRampToValueAtTime(1500, now + 0.45);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.18, now + 0.1);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  osc.connect(g).connect(ac.destination);
  osc.start(now + 0.02);
  osc.stop(now + 0.5);

  // 3) 서리 반짝 (shimmer)
  for (let i = 0; i < 6; i++) {
    const t = now + 0.05 + Math.random() * 0.4;
    const o = ac.createOscillator();
    o.type = "triangle";
    o.frequency.value = 2400 + Math.random() * 3000;
    const gg = ac.createGain();
    gg.gain.setValueAtTime(0.0001, t);
    gg.gain.exponentialRampToValueAtTime(0.06, t + 0.01);
    gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(gg).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.1);
  }
}
