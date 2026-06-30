"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { DoubleSide, SphereGeometry, Vector3 } from "three";
import type { Mesh, Group, WebGLProgramParametersWithUniforms } from "three";
import { playCrack } from "../audio/crack";
import { playBoing } from "../audio/boing";
import { playSnap } from "../audio/snap";
import { useToyStore } from "../store";

const MAX_CRACKS = 96;
const MERGE_DIST = 0.3;
const CRACK_RADIUS = 0.85;

const DENT = 0.3;
const BULGE = 0.16;
const DENT_RADIUS = 0.75;
const GLOBAL_EXPAND = 0.05;
const SIDE_EXPAND = 0.18;
const INNER_DENT = 0.5;
const INNER_BULGE = 0.1;

const INNER_RADIUS = 1.18;
const WAX_RADIUS = 1.2;
const SKIN_RADIUS = 1.3;
const VORONOI_SCALE = 3.0;
const ROUNDNESS = 4.5;

// 속살 모드 잡고 늘리기
const GRAB_RADIUS = 0.85;
const STRETCH_SCALE = 0.006;
const MAX_STRETCH = 0.9;

function makeRounded(radius: number, seg: number) {
  const geo = new SphereGeometry(radius, seg, seg);
  const pos = geo.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const k = Math.pow(
      Math.abs(v.x) ** ROUNDNESS +
        Math.abs(v.y) ** ROUNDNESS +
        Math.abs(v.z) ** ROUNDNESS,
      1 / ROUNDNESS,
    );
    v.multiplyScalar(radius / k);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function WakppuBall({
  onCrack,
}: {
  onCrack?: (pos: Vector3, normal: Vector3, count: number) => void;
}) {
  const group = useRef<Group>(null);
  const skin = useRef<Mesh>(null);
  const hold = useRef(0);
  const crackCount = useRef(0);
  const stretchTarget = useRef(new Vector3());
  const [grabbing, setGrabbing] = useState(false);

  const wakSub = useToyStore((s) => s.wakSub);

  const innerGeo = useMemo(() => makeRounded(INNER_RADIUS, 96), []);
  const waxGeo = useMemo(() => makeRounded(WAX_RADIUS, 128), []);
  const skinGeo = useMemo(() => makeRounded(SKIN_RADIUS, 96), []);

  const uniforms = useRef({
    uCracks: {
      value: Array.from({ length: MAX_CRACKS }, () => new Vector3(999, 999, 999)),
    },
    uCrackLevels: { value: new Array(MAX_CRACKS).fill(0) as number[] },
    uCrackCount: { value: 0 },
    uCrackRadius: { value: CRACK_RADIUS },
    uPressPoint: { value: new Vector3(0, 0, 1) },
    uPress: { value: 0 },
    uStretch: { value: new Vector3() },
    uGrabRadius: { value: GRAB_RADIUS },
  });

  const controls = useThree((s) => s.controls as { enabled: boolean } | null);
  const camera = useThree((s) => s.camera);

  const wakReset = useToyStore((s) => s.wakReset);
  useEffect(() => {
    crackCount.current = 0;
    uniforms.current.uCrackCount.value = 0;
    uniforms.current.uCrackLevels.value.fill(0);
    // 얼음(왁스 복원) 시 속살 변형 잔여 제거 → 눌렀던 자리 노출 방지
    stretchTarget.current.set(0, 0, 0);
    uniforms.current.uStretch.value.set(0, 0, 0);
    hold.current = 0;
    setGrabbing(false);
  }, [wakReset]);

  // 속살 잡고 늘리기 드래그
  useEffect(() => {
    if (!grabbing) return;
    const right = new Vector3();
    const up = new Vector3();
    const onMove = (e: PointerEvent) => {
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      stretchTarget.current
        .addScaledVector(right, e.movementX * STRETCH_SCALE)
        .addScaledVector(up, -e.movementY * STRETCH_SCALE);
      if (stretchTarget.current.length() > MAX_STRETCH) {
        stretchTarget.current.setLength(MAX_STRETCH);
      }
    };
    const onUp = () => {
      const len = stretchTarget.current.length();
      if (len > 0.15) playSnap(Math.min(len / MAX_STRETCH, 1));
      stretchTarget.current.set(0, 0, 0);
      if (controls) controls.enabled = true;
      setGrabbing(false);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [grabbing, camera, controls]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    hold.current *= Math.exp(-dt * 5);
    const press01 = hold.current;
    uniforms.current.uPress.value = press01;
    const expand = 1.0 - Math.exp(-3.0 * press01);
    const sz = 1 + expand * GLOBAL_EXPAND;
    group.current?.scale.set(sz, sz, sz);
    uniforms.current.uStretch.value.lerp(
      stretchTarget.current,
      1 - Math.exp(-dt * 14),
    );
  });

  // 함몰 + 누른 쪽 팽창 (왁스·속살 공통). 늘리기는 속살만(innerDeform에 추가)
  const injectDent = (
    shader: WebGLProgramParametersWithUniforms,
    dent: number,
    bulge: number,
  ) => {
    shader.uniforms.uPressPoint = uniforms.current.uPressPoint;
    shader.uniforms.uPress = uniforms.current.uPress;
    shader.vertexShader =
      `uniform vec3 uPressPoint;
       uniform float uPress;
      ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float dd_ = distance(position, uPressPoint);
       float xx_ = dd_ / ${DENT_RADIUS};
       float core_ = exp(-xx_ * xx_ * 4.0);
       float ring_ = xx_ * exp(-xx_ * xx_ * 2.5) * 1.8;
       float disp_ = core_ * ${dent.toFixed(3)} - ring_ * ${bulge.toFixed(3)};
       transformed -= normalize(position) * uPress * disp_;
       float side_ = max(dot(normalize(position), normalize(uPressPoint)), 0.0);
       transformed += normalize(position) * uPress * side_ * side_ * ${SIDE_EXPAND.toFixed(2)};`,
    );
  };

  const waxCrack = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uCracks = uniforms.current.uCracks;
    shader.uniforms.uCrackLevels = uniforms.current.uCrackLevels;
    shader.uniforms.uCrackCount = uniforms.current.uCrackCount;
    shader.uniforms.uCrackRadius = uniforms.current.uCrackRadius;

    shader.vertexShader = `varying vec3 vWaxPos;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       vWaxPos = position;`,
    );

    shader.fragmentShader =
      `varying vec3 vWaxPos;
       uniform vec3 uCracks[${MAX_CRACKS}];
       uniform float uCrackLevels[${MAX_CRACKS}];
       uniform int uCrackCount;
       uniform float uCrackRadius;
       vec3 vh3(vec3 p){
         p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
                  dot(p, vec3(269.5, 183.3, 246.1)),
                  dot(p, vec3(113.5, 271.9, 124.6)));
         return fract(sin(p) * 43758.5453);
       }
       vec2 voronoi(vec3 x){
         vec3 g = floor(x); vec3 f = fract(x);
         float f1 = 1e9; float f2 = 1e9;
         for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
           vec3 b = vec3(float(i), float(j), float(k));
           vec3 r = b - f + vh3(g + b);
           float d = dot(r, r);
           if(d < f1){ f2 = f1; f1 = d; } else if(d < f2){ f2 = d; }
         }
         return vec2(sqrt(f1), sqrt(f2));
       }
       float crackEdge(vec3 dir, float lvl){
         vec2 v1 = voronoi(dir * ${VORONOI_SCALE.toFixed(1)});
         float e = v1.y - v1.x;
         if (lvl > 1.5) { vec2 v2 = voronoi(dir * ${(VORONOI_SCALE * 1.8).toFixed(2)}); e = min(e, v2.y - v2.x); }
         if (lvl > 2.5) { vec2 v3 = voronoi(dir * ${(VORONOI_SCALE * 2.8).toFixed(2)}); e = min(e, v3.y - v3.x); }
         return e;
       }
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
       {
         vec3 dir = normalize(vWaxPos);
         bool cracked = false;
         for (int i = 0; i < ${MAX_CRACKS}; i++) {
           if (i >= uCrackCount) break;
           float dd = distance(dir, normalize(uCracks[i]));
           float infl = 1.0 - smoothstep(0.0, uCrackRadius, dd);
           if (infl > 0.02) {
             float e = crackEdge(dir, uCrackLevels[i]);
             float gap = 0.06 * infl * (1.0 + (uCrackLevels[i] - 1.0) * 0.5);
             if (e < gap) cracked = true;
           }
         }
         if (cracked) discard;
       }`,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
       {
         vec3 dir = normalize(vWaxPos);
         float dark = 1.0;
         for (int i = 0; i < ${MAX_CRACKS}; i++) {
           if (i >= uCrackCount) break;
           float dd = distance(dir, normalize(uCracks[i]));
           float infl = 1.0 - smoothstep(0.0, uCrackRadius, dd);
           if (infl > 0.001) {
             float e = crackEdge(dir, uCrackLevels[i]);
             float line = smoothstep(0.0, 0.08, e);
             dark = min(dark, mix(1.0, mix(0.2, 1.0, line), infl));
           }
         }
         diffuseColor.rgb *= dark;
       }`,
    );
  };

  const waxBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    injectDent(shader, DENT, BULGE);
    waxCrack(shader);
  };

  // 속살: 함몰 + 잡고 늘리기 (속살만)
  const innerDeform = (shader: WebGLProgramParametersWithUniforms) => {
    injectDent(shader, INNER_DENT, INNER_BULGE);
    shader.uniforms.uStretch = uniforms.current.uStretch;
    shader.uniforms.uGrabRadius = uniforms.current.uGrabRadius;
    shader.vertexShader =
      `uniform vec3 uStretch;
       uniform float uGrabRadius;
      ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float gs_ = distance(position, uPressPoint);
       float gf_ = exp(-(gs_ * gs_) / (uGrabRadius * uGrabRadius));
       transformed += uStretch * gf_;`,
    );
  };

  const addCrack = (lp: Vector3) => {
    const cracks = uniforms.current.uCracks.value;
    const levels = uniforms.current.uCrackLevels.value;
    for (let i = 0; i < crackCount.current; i++) {
      if (cracks[i].distanceTo(lp) < MERGE_DIST) {
        levels[i] = Math.min(levels[i] + 1, 3);
        return;
      }
    }
    if (crackCount.current < MAX_CRACKS) {
      cracks[crackCount.current].copy(lp);
      levels[crackCount.current] = 1;
      crackCount.current += 1;
      uniforms.current.uCrackCount.value = crackCount.current;
    }
  };

  return (
    <group ref={group}>
      {/* 속살 */}
      <mesh geometry={innerGeo}>
        <meshPhysicalMaterial
          color="#ff9ec4"
          roughness={0.2}
          transmission={0.55}
          thickness={1.2}
          ior={1.33}
          clearcoat={0.4}
          transparent
          opacity={0.95}
          onBeforeCompile={innerDeform}
        />
      </mesh>

      {/* 왁스: 얼음(wax) 모드에서만. 클릭으로 부숨 */}
      <mesh geometry={waxGeo} visible={wakSub === "wax"}>
        <meshStandardMaterial
          color="#bcd8f2"
          roughness={0.5}
          metalness={0}
          side={DoubleSide}
          onBeforeCompile={waxBeforeCompile}
        />
      </mesh>

      {/* 투명 클릭 레이어: wax=탭으로 부숨, jelly=드래그로 늘리기 */}
      <mesh
        ref={skin}
        geometry={skinGeo}
        onPointerDown={(e) => {
          if (wakSub !== "jelly") return; // 부시기는 onClick
          e.stopPropagation();
          const lp = skin.current!.worldToLocal(e.point.clone());
          uniforms.current.uPressPoint.value.copy(lp);
          stretchTarget.current.set(0, 0, 0);
          hold.current = 1;
          playBoing();
          if (controls) controls.enabled = false;
          setGrabbing(true);
        }}
        onClick={(e) => {
          if (wakSub !== "wax") return; // 늘리기는 onPointerDown
          e.stopPropagation();
          const lp = skin.current!.worldToLocal(e.point.clone());
          uniforms.current.uPressPoint.value.copy(lp);
          hold.current = 1;
          addCrack(lp);
          playCrack();
          if (onCrack && skin.current) {
            const wp = skin.current.localToWorld(lp.clone());
            const wn = lp
              .clone()
              .normalize()
              .transformDirection(skin.current.matrixWorld);
            const pr = (e.nativeEvent as PointerEvent).pressure || 0.5;
            onCrack(wp, wn, Math.round(2 + pr * 3));
          }
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
