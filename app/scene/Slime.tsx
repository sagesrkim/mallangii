"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import type { Mesh, Group, WebGLProgramParametersWithUniforms } from "three";
import { playSquish } from "../audio/squish";
import { playSnap } from "../audio/snap";
import { useToyStore } from "../store";

const STIFFNESS = 200;
const DAMPING = 18;

const DENT = 0.42;
const BULGE = 0.28;
const RADIUS = 0.95;
const GLOBAL_EXPAND = 0.06;
const SIDE_EXPAND = 0.2;
const ALPHA_CUT = 0.78;

const INNER_RADIUS = 1.06;
const SHELL_DETAIL = 6;
const INNER_DETAIL = 6;

const BUMP_FREQ = 13;
const BUMP_STRENGTH = 0.0; // 매끈한 젤리 속살

const GRAB_RADIUS = 0.85;
const STRETCH_SCALE = 0.006;
const MAX_STRETCH = 0.9;

export function Slime() {
  const group = useRef<Group>(null);
  const shell = useRef<Mesh>(null);
  const pressed = useRef(false);
  const p = useRef(0);
  const pv = useRef(0);
  const hold = useRef(0);
  const pressure = useRef(0.5);
  const stretchTarget = useRef(new Vector3());

  const uniforms = useRef({
    uClickLocal: { value: new Vector3(0, 0, 1) },
    uPress: { value: 0 },
    uRadius: { value: RADIUS },
    uStretch: { value: new Vector3() },
    uGrabRadius: { value: GRAB_RADIUS },
  });

  const controls = useThree((s) => s.controls as { enabled: boolean } | null);
  const camera = useThree((s) => s.camera);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    // 점도: 매 프레임 최신값. 높을수록 천천히 눌리고 슬로우모션 복원
    const visc = useToyStore.getState().slimeViscosity;
    const holdSpeed = 4.5 - visc * 3.6;
    const stiffness = STIFFNESS - visc * 196;
    const damping = DAMPING + visc * 120;
    if (pressed.current) hold.current = Math.min(hold.current + dt * holdSpeed, 1.0);
    else hold.current = 0;
    const target = hold.current * (0.55 + pressure.current * 0.9);
    // semi-implicit Euler + 암시적 감쇠: damping이 커도 발산하지 않음
    pv.current += -stiffness * (p.current - target) * dt;
    pv.current /= 1 + damping * dt;
    p.current += pv.current * dt;

    const press01 = Math.max(p.current, 0);
    uniforms.current.uPress.value = press01;
    const expand = 1.0 - Math.exp(-3.0 * press01);
    const sz = 1 + expand * GLOBAL_EXPAND;
    group.current?.scale.set(sz, sz, sz);

    // 잡고 늘리기 복원도 점도 연동: 쫀득할수록 뗀 직후부터 천천히 줄어듦
    const stretchRate = 14 - visc * 12.5;
    uniforms.current.uStretch.value.lerp(
      stretchTarget.current,
      1 - Math.exp(-dt * stretchRate),
    );
  });

  const injectDent = (
    shader: WebGLProgramParametersWithUniforms,
    radial: boolean,
  ) => {
    shader.uniforms.uClickLocal = uniforms.current.uClickLocal;
    shader.uniforms.uPress = uniforms.current.uPress;
    shader.uniforms.uRadius = uniforms.current.uRadius;
    shader.uniforms.uStretch = uniforms.current.uStretch;
    shader.uniforms.uGrabRadius = uniforms.current.uGrabRadius;
    shader.vertexShader =
      `uniform vec3 uClickLocal;
       uniform float uPress;
       uniform float uRadius;
       uniform vec3 uStretch;
       uniform float uGrabRadius;
       varying vec3 vLocalPos;
      ` + shader.vertexShader;
    const dir = radial ? "normalize(position)" : "normalize(objectNormal)";
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       vLocalPos = position;
       // 함몰도 방향 기반: 껍질·속살이 같은 깊이로 들어가 껍질이 속살을 뚫지 않음
       float d = distance(normalize(position), normalize(uClickLocal));
       float x = d / uRadius;
       float core = exp(-x * x * 4.0);
       float ring = x * exp(-x * x * 2.5) * 1.8;
       float disp = core * ${DENT.toFixed(2)} - ring * ${BULGE.toFixed(2)};
       transformed -= ${dir} * uPress * disp;
       float side = max(dot(normalize(position), normalize(uClickLocal)), 0.0);
       transformed += normalize(position) * uPress * side * side * ${SIDE_EXPAND.toFixed(2)};
       // 방향 기반 falloff: 껍질·속살이 동일하게 늘어나 속살이 껍질을 뚫지 않음
       float gd = distance(normalize(position), normalize(uClickLocal));
       float gfall = exp(-(gd * gd) / (uGrabRadius * uGrabRadius));
       transformed += uStretch * gfall;`,
    );
  };

  const shellBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    injectDent(shader, false);
    shader.fragmentShader =
      `uniform vec3 uClickLocal;
       uniform float uPress;
       uniform float uRadius;
       varying vec3 vLocalPos;
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>
       float fd = distance(vLocalPos, uClickLocal);
       float ffall = 1.0 - smoothstep(0.0, uRadius, fd);
       gl_FragColor.a *= (1.0 - ffall * uPress * ${ALPHA_CUT.toFixed(2)});`,
    );
  };

  const innerBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    injectDent(shader, true);
    shader.vertexShader =
      `varying vec3 vBumpObjPos;
       varying vec3 vBumpViewPos;
      ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
       vBumpObjPos = position;
       vBumpViewPos = - mvPosition.xyz;`,
    );
    shader.fragmentShader =
      `varying vec3 vBumpObjPos;
       varying vec3 vBumpViewPos;
       float bhash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123); }
       float bnoise(vec3 p){
         vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
         return mix(mix(mix(bhash(i + vec3(0.,0.,0.)), bhash(i + vec3(1.,0.,0.)), f.x),
                        mix(bhash(i + vec3(0.,1.,0.)), bhash(i + vec3(1.,1.,0.)), f.x), f.y),
                    mix(mix(bhash(i + vec3(0.,0.,1.)), bhash(i + vec3(1.,0.,1.)), f.x),
                        mix(bhash(i + vec3(0.,1.,1.)), bhash(i + vec3(1.,1.,1.)), f.x), f.y), f.z);
       }
       float bfbm(vec3 p){ return bnoise(p) * 0.6 + bnoise(p * 2.03) * 0.3 + bnoise(p * 4.01) * 0.1; }
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `#include <normal_fragment_maps>
       {
         float h = bfbm(vBumpObjPos * ${BUMP_FREQ.toFixed(1)});
         vec2 dHdxy = vec2(dFdx(h), dFdy(h)) * ${BUMP_STRENGTH.toFixed(2)};
         vec3 sigX = dFdx(vBumpViewPos);
         vec3 sigY = dFdy(vBumpViewPos);
         vec3 R1 = cross(sigY, normal);
         vec3 R2 = cross(normal, sigX);
         float fDet = dot(sigX, R1);
         vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
         normal = normalize(abs(fDet) * normal - vGrad);
       }`,
    );
  };

  const press = () => {
    pressed.current = true;
    // 짧은 탭 대응 점프. 쫀득할수록 작게 → 클릭 순간 확 눌리지 않고 서서히
    const visc = useToyStore.getState().slimeViscosity;
    hold.current = Math.max(hold.current, 0.5 * (1 - visc));
    if (controls) controls.enabled = false;
    playSquish();
  };

  return (
    <group ref={group}>
      {/* 속살 (매끈한 젤리) */}
      <mesh>
        <icosahedronGeometry args={[INNER_RADIUS, INNER_DETAIL]} />
        <meshStandardMaterial
          color="#f7f1e6"
          roughness={0.85}
          metalness={0}
          onBeforeCompile={innerBeforeCompile}
        />
      </mesh>

      {/* 껍질 (클릭=함몰, 드래그=잡고 늘리기). 리렌더 없이 window로 드래그 추적 */}
      <mesh
        ref={shell}
        onPointerDown={(e) => {
          e.stopPropagation();
          const local = shell.current!.worldToLocal(e.point.clone());
          uniforms.current.uClickLocal.value.copy(local);
          pressure.current =
            e.nativeEvent.pressure > 0 ? e.nativeEvent.pressure : 0.5;
          stretchTarget.current.set(0, 0, 0);
          press();

          const right = new Vector3();
          const up = new Vector3();
          const onMove = (ev: PointerEvent) => {
            right.setFromMatrixColumn(camera.matrixWorld, 0);
            up.setFromMatrixColumn(camera.matrixWorld, 1);
            stretchTarget.current
              .addScaledVector(right, ev.movementX * STRETCH_SCALE)
              .addScaledVector(up, -ev.movementY * STRETCH_SCALE);
            if (stretchTarget.current.length() > MAX_STRETCH) {
              stretchTarget.current.setLength(MAX_STRETCH);
            }
          };
          const onUp = () => {
            const len = stretchTarget.current.length();
            if (len > 0.15) playSnap(Math.min(len / MAX_STRETCH, 1));
            stretchTarget.current.set(0, 0, 0);
            pressed.current = false;
            if (controls) controls.enabled = true;
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
        }}
      >
        <icosahedronGeometry args={[1.3, SHELL_DETAIL]} />
        <meshPhysicalMaterial
          color="#2fbf98"
          roughness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.25}
          ior={1.35}
          sheen={0.6}
          sheenColor="#bafff0"
          transparent
          opacity={0.8}
          onBeforeCompile={shellBeforeCompile}
        />
      </mesh>
    </group>
  );
}
