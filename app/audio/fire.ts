// 불 버튼: 왁스가 녹아내리는 "화르륵" + 타닥 불티 소리.

import { getCtx } from "./context";

export function playFire(): void {
  const ac = getCtx();
  const now = ac.currentTime;
  const dur = 0.7;

  // 화르륵 — 필터가 열렸다 닫히는 따뜻한 노이즈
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
  lp.frequency.setValueAtTime(300, now);
  lp.frequency.exponentialRampToValueAtTime(1200, now + 0.22);
  lp.frequency.exponentialRampToValueAtTime(500, now + dur);
  const g = ac.createGain();
  g.gain.value = 0.32;
  src.connect(lp).connect(g).connect(ac.destination);
  src.start(now);

  // 타닥 — 불티 크래클 몇 개
  const sparks = 4 + Math.floor(Math.random() * 4);
  for (let s = 0; s < sparks; s++) {
    const t = now + 0.05 + Math.random() * (dur - 0.1);
    const slen = Math.max(1, Math.floor(ac.sampleRate * 0.02));
    const sb = ac.createBuffer(1, slen, ac.sampleRate);
    const sd = sb.getChannelData(0);
    for (let i = 0; i < slen; i++) {
      const tt = i / slen;
      sd[i] = (Math.random() * 2 - 1) * (1 - tt) * (1 - tt);
    }
    const ssrc = ac.createBufferSource();
    ssrc.buffer = sb;
    const hp = ac.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2200 + Math.random() * 1500;
    const sg = ac.createGain();
    sg.gain.value = 0.1 + Math.random() * 0.12;
    ssrc.connect(hp).connect(sg).connect(ac.destination);
    ssrc.start(t);
  }
}
