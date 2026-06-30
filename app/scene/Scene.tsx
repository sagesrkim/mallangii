"use client";

import { Suspense, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { Vector3 } from "three";
import { Slime } from "./Slime";
import { WakppuBall } from "./WakppuBall";
import { WaxDebris } from "./WaxDebris";
import type { WaxDebrisHandle } from "./WaxDebris";
import { useToyStore } from "../store";

// 화면이 작아지면 토이도 비례해 작아짐 (반응형)
const BASE = 950; // 이 픽셀 이상에서 원래 크기(1.0). 작을수록 여백 늘고 토이 축소
const MIN_SCALE = 0.4;

function ResponsiveToy({
  onCrack,
}: {
  onCrack: (pos: Vector3, normal: Vector3, count: number) => void;
}) {
  const mode = useToyStore((s) => s.mode);
  const size = useThree((s) => s.size);
  const scale = Math.min(
    1,
    Math.max(MIN_SCALE, Math.min(size.width, size.height) / BASE),
  );

  // 둘 다 미리 마운트하고 visible만 토글 → 탭 전환 즉시 (안 보이는 쪽은 클릭도 안 받음)
  // visible=false여도 raycast는 클릭을 감지하므로, 안 쓰는 토이는 화면 밖으로 치워 클릭 가로채기 방지
  return (
    <group scale={scale}>
      <group
        visible={mode === "mallang"}
        position={mode === "mallang" ? [0, 0, 0] : [0, -1000, 0]}
      >
        <Slime />
      </group>
      <group
        visible={mode === "wakppu"}
        position={mode === "wakppu" ? [0, 0, 0] : [0, -1000, 0]}
      >
        <WakppuBall onCrack={onCrack} />
      </group>
    </group>
  );
}

export default function Scene() {
  const debrisRef = useRef<WaxDebrisHandle>(null);
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 45 }}
      dpr={[1, 2]}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh" }}
    >
      <color attach="background" args={["#eaf2ff"]} />
      {/* 전체 밝기를 낮춰 쌀알 굴곡의 음영 대비를 살림 */}
      <ambientLight intensity={0.2} />
      <Suspense fallback={null}>
        <Environment resolution={256}>
          <Lightformer intensity={0.85} position={[0, 5, 1]} scale={[12, 12, 1]} />
          <Lightformer intensity={0.55} position={[0, -5, 1]} scale={[12, 12, 1]} />
          <Lightformer intensity={0.7} position={[5, 0, 1]} scale={[12, 12, 1]} />
          <Lightformer intensity={0.7} position={[-5, 0, 1]} scale={[12, 12, 1]} />
          <Lightformer intensity={0.7} position={[0, 0, 5]} scale={[12, 12, 1]} />
          <Lightformer intensity={0.55} position={[0, 0, -5]} scale={[12, 12, 1]} />
        </Environment>
      </Suspense>

      {/* 굴곡·형태감용 방향광 (음영 생성). 환경광이 약해져 음영 대비가 또렷 */}
      <directionalLight position={[3, 4, 5]} intensity={0.9} />

      <ResponsiveToy
        onCrack={(p, n, c) => debrisRef.current?.spawn(p, n, c)}
      />
      <WaxDebris ref={debrisRef} />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom={false}
        rotateSpeed={0.8}
      />

      {/* 밝은 부분(속살 등) 글로우 → 슬라임/젤 느낌 */}
      <EffectComposer>
        <Bloom
          luminanceThreshold={0.82}
          luminanceSmoothing={0.4}
          intensity={0.22}
          mipmapBlur
        />
      </EffectComposer>
    </Canvas>
  );
}
