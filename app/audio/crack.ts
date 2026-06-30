// 왁뿌볼: 두꺼운 왁스가 갈라지는 "쩌어억/우드득".
// 둔탁한 어택 + 거친 노이즈가 찢어지는 rip(갈라짐 핵심) + 아주 짧은 저역 무게 + 불규칙 미세 크랙.
// 톤(사인 공진)은 '두드림'처럼 들려서 배제 — 갈라짐은 거친 노이즈 파열음.

import { getCtx } from "./context";

export function playCrack(): void {
  const ac = getCtx();
  const now = ac.currentTime;

  // 1) 둔탁한 어택 "쩍" — 짧고 거친 중저역 노이즈 버스트
  const alen = Math.max(1, Math.floor(ac.sampleRate * 0.018));
  const abuf = ac.createBuffer(1, alen, ac.sampleRate);
  const ad = abuf.getChannelData(0);
  for (let i = 0; i < alen; i++) {
    ad[i] = (Math.random() * 2 - 1) * (1 - i / alen);
  }
  const asrc = ac.createBufferSource();
  asrc.buffer = abuf;
  const alp = ac.createBiquadFilter();
  alp.type = "lowpass";
  alp.frequency.value = 1600;
  const ag = ac.createGain();
  ag.gain.value = 0.45;
  asrc.connect(alp).connect(ag).connect(ac.destination);
  asrc.start(now);

  // 2) 갈라지는 "쩌어억" — 거친 노이즈를 lowpass가 하강하며 찢어짐 (두꺼운 갈라짐의 핵심)
  const rlen = Math.max(1, Math.floor(ac.sampleRate * 0.22));
  const rbuf = ac.createBuffer(1, rlen, ac.sampleRate);
  const rd = rbuf.getChannelData(0);
  for (let i = 0; i < rlen; i++) {
    rd[i] = Math.random() * 2 - 1;
  }
  const rsrc = ac.createBufferSource();
  rsrc.buffer = rbuf;
  const rlp = ac.createBiquadFilter();
  rlp.type = "lowpass";
  rlp.frequency.setValueAtTime(2200, now);
  rlp.frequency.exponentialRampToValueAtTime(280, now + 0.22); // 찢어지며 점점 둔탁하게
  rlp.Q.value = 3;
  const rg = ac.createGain();
  rg.gain.setValueAtTime(0.0001, now);
  rg.gain.exponentialRampToValueAtTime(0.3, now + 0.015);
  rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  rsrc.connect(rlp).connect(rg).connect(ac.destination);
  rsrc.start(now);

  // 3) 저역 무게 — 아주 짧게 (길면 '창문 두드림'처럼 들림)
  const thump = ac.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(110, now);
  thump.frequency.exponentialRampToValueAtTime(42, now + 0.07);
  const tg = ac.createGain();
  tg.gain.setValueAtTime(0.0001, now);
  tg.gain.exponentialRampToValueAtTime(0.22, now + 0.008);
  tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
  thump.connect(tg).connect(ac.destination);
  thump.start(now);
  thump.stop(now + 0.08);

  // 4) 우드득 — 빠른 연속 미세 크랙 (불규칙한 다중 파열)
  const grains = 8 + Math.floor(Math.random() * 6);
  for (let gi = 0; gi < grains; gi++) {
    const t = now + Math.random() * 0.14;
    const dur = 0.012 + Math.random() * 0.035;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const tt = i / len;
      d[i] = (Math.random() * 2 - 1) * (1 - tt) * (1 - tt);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 500 + Math.random() * 1400;
    bp.Q.value = 1.2;
    const gg = ac.createGain();
    gg.gain.value = 0.1 + Math.random() * 0.16;
    src.connect(bp).connect(gg).connect(ac.destination);
    src.start(t);
  }
}
