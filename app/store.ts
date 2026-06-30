"use client";

import { create } from "zustand";

export type ToyMode = "mallang" | "wakppu";

export type WakSub = "wax" | "jelly"; // 왁뿌볼: 왁스 부시기 / 속살 말랑이

interface ToyState {
  mode: ToyMode;
  setMode: (mode: ToyMode) => void;
  wakReset: number; // 증가할 때마다 왁뿌볼 균열 리셋
  resetWak: () => void;
  wakSub: WakSub;
  setWakSub: (sub: WakSub) => void;
  slimeViscosity: number; // 0(묽음·빠른 복원) ~ 1(쫀득·느린 복원)
  setSlimeViscosity: (v: number) => void;
}

export const useToyStore = create<ToyState>((set) => ({
  mode: "mallang",
  setMode: (mode) => set({ mode }),
  wakReset: 0,
  resetWak: () => set((s) => ({ wakReset: s.wakReset + 1 })),
  wakSub: "wax",
  setWakSub: (wakSub) => set({ wakSub }),
  slimeViscosity: 0,
  setSlimeViscosity: (slimeViscosity) => set({ slimeViscosity }),
}));
