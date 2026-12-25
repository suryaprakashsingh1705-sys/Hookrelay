import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

interface HookRelayCoreProps {
  isDark: boolean;
  selected: boolean;
  onSelect: () => void;
}

export const HookRelayCore: React.FC<HookRelayCoreProps> = ({
  isDark,
  selected,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.28;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.45;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.x -= delta * 0.35;
    }
  });

  const coreColor = selected ? '#8b5cf6' : '#6366f1';
  const emissiveIntensity = selected ? 0.85 : isDark ? 0.45 : 0.25;

  return (
    <Float speed={1.6} rotationIntensity={0.2} floatIntensity={0.35}>
      <group
        ref={groupRef}
        position={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <RoundedBox args={[1.15, 1.15, 1.15]} radius={0.2} smoothness={4}>
          <meshStandardMaterial
            color={coreColor}
            emissive="#4f46e5"
            emissiveIntensity={emissiveIntensity}
            metalness={0.55}
            roughness={0.22}
          />
        </RoundedBox>

        <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[1.05, 0.04, 16, 64]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={isDark ? 0.7 : 0.35}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>

        <mesh ref={ring2Ref} rotation={[0, Math.PI / 4, Math.PI / 3]}>
          <torusGeometry args={[1.28, 0.03, 16, 64]} />
          <meshStandardMaterial
            color="#a78bfa"
            emissive="#8b5cf6"
            emissiveIntensity={isDark ? 0.6 : 0.3}
            metalness={0.6}
            roughness={0.25}
          />
        </mesh>
      </group>
    </Float>
  );
};
