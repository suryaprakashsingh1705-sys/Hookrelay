import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';

interface NetworkNodeProps {
  position: [number, number, number];
  label: string;
  color: string;
  selected: boolean;
  isDark: boolean;
  onSelect: () => void;
}

export const NetworkNode: React.FC<NetworkNodeProps> = ({
  position,
  label,
  color,
  selected,
  isDark,
  onSelect,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);
  const targetScaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    elapsedRef.current += delta;
    meshRef.current.position.y = Math.sin(elapsedRef.current * 1.4 + position[0]) * 0.08;
    const targetScale = hovered || selected ? 1.16 : 1;
    targetScaleVec.set(targetScale, targetScale, targetScale);
    meshRef.current.scale.lerp(targetScaleVec, 0.12);
  });

  const labelColor = selected ? '#6366f1' : isDark ? '#e2e8f0' : '#0f172a';

  return (
    <group position={position}>
      <RoundedBox
        ref={meshRef}
        args={[0.72, 0.72, 0.72]}
        radius={0.14}
        smoothness={4}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered || selected ? 0.7 : isDark ? 0.3 : 0.15}
          metalness={0.4}
          roughness={0.28}
        />
      </RoundedBox>

      <Billboard position={[0, -0.66, 0]} follow>
        <Text
          fontSize={0.2}
          fontWeight={600}
          color={labelColor}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.015}
          outlineColor={isDark ? '#0b1020' : '#f8fafc'}
        >
          {label}
        </Text>
      </Billboard>
    </group>
  );
};
