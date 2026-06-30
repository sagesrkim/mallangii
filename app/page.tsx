"use client";

import dynamic from "next/dynamic";
import { Guide } from "./ui/Guide";
import { ModeToggle } from "./ui/ModeToggle";
import { Credit } from "./ui/Credit";
import { ResetButton } from "./ui/ResetButton";
import { SoundHint } from "./ui/SoundHint";
import { ViscositySlider } from "./ui/ViscositySlider";

// Canvas는 브라우저(WebGL) 전용 → SSR 비활성화
const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

export default function Home() {
  return (
    <>
      <Scene />
      <ModeToggle />
      <ResetButton />
      <Guide />
      <Credit />
      <SoundHint />
      <ViscositySlider />
    </>
  );
}
