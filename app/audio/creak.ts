// 왁뿌볼 "저항" 소리: 깨지기 전 낮게 삐걱대는 소리(누를수록 pitch·volume↑).
// 누르는 동안 지속(loop), 떼면 멈춤.

import { getCtx } from "./context";

let osc: OscillatorNode | null = null;
let gain: GainNode | null = null;
let filter: BiquadFilterNode | null = null;

export function startCreak(): void {
  if (osc) return; // 이미 울리는 중
  const ac = getCtx();
  osc = ac.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.value = 55;
  filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 260;
  filter.Q.value = 4;
  gain = ac.createGain();
  gain.gain.value = 0.0001;
  osc.connect(filter).connect(gain).connect(ac.destination);
  osc.start();
}

// t: 0~1 (저항 압력) → pitch·volume·밝기 증가
export function updateCreak(t: number): void {
  if (!osc || !gain || !filter) return;
  const now = getCtx().currentTime;
  osc.frequency.setTargetAtTime(55 + t * 150, now, 0.04);
  filter.frequency.setTargetAtTime(260 + t * 700, now, 0.04);
  gain.gain.setTargetAtTime(0.02 + t * 0.13, now, 0.04);
}

export function stopCreak(): void {
  if (!osc || !gain) return;
  const ac = getCtx();
  gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05);
  osc.stop(ac.currentTime + 0.25);
  osc = null;
  gain = null;
  filter = null;
}
