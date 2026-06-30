"use client";

import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Euler, Object3D, Vector3 } from "three";
import type { InstancedMesh } from "three";

const MAX = 160; // 동시 파편 최대 수
const GRAVITY = 6.5;
const LIFE = 1.6; // 초
const FLOOR = -2.3; // 바닥 높이
const SIZE = 0.07; // 조각 크기

export interface WaxDebrisHandle {
  spawn: (pos: Vector3, normal: Vector3, count: number) => void;
}

interface Part {
  pos: Vector3;
  vel: Vector3;
  rot: Euler;
  angVel: Vector3;
  life: number;
}

export const WaxDebris = forwardRef<WaxDebrisHandle>(function WaxDebris(_, ref) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const cursor = useRef(0);

  const parts = useMemo<Part[]>(
    () =>
      Array.from({ length: MAX }, () => ({
        pos: new Vector3(),
        vel: new Vector3(),
        rot: new Euler(),
        angVel: new Vector3(),
        life: 0,
      })),
    [],
  );

  useImperativeHandle(
    ref,
    () => ({
      spawn(pos, normal, count) {
        for (let k = 0; k < count; k++) {
          const p = parts[cursor.current % MAX];
          cursor.current++;
          p.pos.copy(pos);
          // 법선 바깥으로 튀고 + 무작위 + 위로
          p.vel
            .copy(normal)
            .multiplyScalar(0.8 + Math.random() * 1.2)
            .add(
              new Vector3(
                (Math.random() - 0.5) * 1.6,
                0.6 + Math.random() * 1.4,
                (Math.random() - 0.5) * 1.6,
              ),
            );
          p.rot.set(
            Math.random() * 6.28,
            Math.random() * 6.28,
            Math.random() * 6.28,
          );
          p.angVel.set(
            (Math.random() - 0.5) * 9,
            (Math.random() - 0.5) * 9,
            (Math.random() - 0.5) * 9,
          );
          p.life = LIFE;
        }
      },
    }),
    [parts],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const m = mesh.current;
    if (!m) return;

    for (let i = 0; i < MAX; i++) {
      const p = parts[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vel.y -= GRAVITY * dt;
        p.pos.addScaledVector(p.vel, dt);
        if (p.pos.y < FLOOR) {
          p.pos.y = FLOOR; // 바닥에 쌓임
          p.vel.set(0, 0, 0);
          p.angVel.multiplyScalar(0.6);
        }
        p.rot.x += p.angVel.x * dt;
        p.rot.y += p.angVel.y * dt;
        p.rot.z += p.angVel.z * dt;

        dummy.position.copy(p.pos);
        dummy.rotation.copy(p.rot);
        const fade = Math.min(1, p.life * 2.5); // 끝에 줄며 사라짐
        dummy.scale.setScalar(SIZE * fade);
      } else {
        dummy.scale.setScalar(0);
      }
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false}>
      <tetrahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#bcd8f2" roughness={0.6} metalness={0} />
    </instancedMesh>
  );
});
