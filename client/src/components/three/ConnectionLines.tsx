import React from 'react';
import { QuadraticBezierLine } from '@react-three/drei';

interface ConnectionLinesProps {
  nodes: Array<{
    from: [number, number, number];
    to: [number, number, number];
    mid: [number, number, number];
    color: string;
  }>;
  isDark: boolean;
}

export const ConnectionLines: React.FC<ConnectionLinesProps> = ({ nodes, isDark }) => {
  return (
    <group>
      {nodes.map((edge, idx) => (
        <QuadraticBezierLine
          key={idx}
          start={edge.from}
          end={edge.to}
          mid={edge.mid}
          color={edge.color}
          lineWidth={1.8}
          transparent
          opacity={isDark ? 0.65 : 0.75}
        />
      ))}
    </group>
  );
};
