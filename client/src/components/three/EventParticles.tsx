import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface PathSegment {
  from: [number, number, number];
  to: [number, number, number];
  mid: [number, number, number];
  color: string;
}

interface EventParticlesProps {
  segments: PathSegment[];
  particlesPerSegment?: number;
}

function quadBezierPoint(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  t: number,
  out: THREE.Vector3
) {
  const oneMinusT = 1 - t;
  out.set(
    oneMinusT * oneMinusT * p0.x + 2 * oneMinusT * t * p1.x + t * t * p2.x,
    oneMinusT * oneMinusT * p0.y + 2 * oneMinusT * t * p1.y + t * t * p2.y,
    oneMinusT * oneMinusT * p0.z + 2 * oneMinusT * t * p1.z + t * t * p2.z
  );
}

export const EventParticles: React.FC<EventParticlesProps> = ({
  segments,
  particlesPerSegment = 2,
}) => {
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  const elapsedRef = useRef(0);
  const temp = useMemo(() => new THREE.Vector3(), []);

  const items = useMemo(() => {
    const list: Array<{
      p0: THREE.Vector3;
      p1: THREE.Vector3;
      p2: THREE.Vector3;
      color: string;
      offset: number;
      speed: number;
    }> = [];

    segments.forEach((seg, sIdx) => {
      for (let i = 0; i < particlesPerSegment; i++) {
        list.push({
          p0: new THREE.Vector3(...seg.from),
          p1: new THREE.Vector3(...seg.mid),
          p2: new THREE.Vector3(...seg.to),
          color: seg.color,
          offset: (sIdx * 0.22 + i / particlesPerSegment) % 1,
          speed: 0.38,
        });
      }
    });
    return list;
  }, [segments, particlesPerSegment]);

  useFrame((_, delta) => {
    elapsedRef.current += delta;
    const elapsed = elapsedRef.current;
    items.forEach((item, idx) => {
      const mesh = refs.current[idx];
      if (!mesh) return;
      const t = (elapsed * item.speed + item.offset) % 1;
      quadBezierPoint(item.p0, item.p1, item.p2, t, temp);
      mesh.position.copy(temp);
    });
  });

  return (
    <group>
      {items.map((item, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
        >
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial
            color={item.color}
            emissive={item.color}
            emissiveIntensity={1.2}
          />
        </mesh>
      ))}
    </group>
  );
};
