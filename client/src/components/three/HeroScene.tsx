import React, { Component, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';
import { HookRelayCore } from './HookRelayCore';
import { NetworkNode } from './NetworkNode';
import { ConnectionLines } from './ConnectionLines';
import { EventParticles } from './EventParticles';
import { ARCHITECTURE_NODES, SceneFallback } from './SceneFallback';

interface SceneErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface SceneErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, SceneErrorBoundaryState> {
  state: SceneErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

const CameraRig: React.FC = () => {
  const { camera, pointer } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    target.set(pointer.x * 0.45, pointer.y * 0.28 + 0.2, 6.4);
    camera.position.lerp(target, 0.04);
    camera.lookAt(0, 0, 0);
  });

  return null;
};

export const HeroScene: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string>('core');
  const [inView, setInView] = useState(true);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const webglOk = useMemo(() => isWebGLAvailable(), []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMotion);

    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMotion);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const selectedNode =
    ARCHITECTURE_NODES.find((n) => n.id === selectedId) ?? ARCHITECTURE_NODES[1];

  if (!webglOk || reducedMotion) {
    return (
      <div ref={containerRef} className="hr-hero-3d-wrapper">
        <SceneFallback
          selectedId={selectedId}
          onSelect={setSelectedId}
          reason={
            reducedMotion
              ? 'Static architecture view active (prefers-reduced-motion enabled).'
              : 'Static architecture view active (WebGL unavailable).'
          }
        />
      </div>
    );
  }

  const segments = [
    {
      from: [-2.6, 1.1, -0.3] as [number, number, number],
      to: [0, 0, 0] as [number, number, number],
      mid: [-1.3, 1.25, 0.4] as [number, number, number],
      color: '#38bdf8',
    },
    {
      from: [0, 0, 0] as [number, number, number],
      to: [2.4, 1.0, -0.2] as [number, number, number],
      mid: [1.2, 1.15, 0.35] as [number, number, number],
      color: '#8b5cf6',
    },
    {
      from: [2.4, 1.0, -0.2] as [number, number, number],
      to: [1.9, -1.25, 0.25] as [number, number, number],
      mid: [2.6, -0.1, 0.5] as [number, number, number],
      color: '#6366f1',
    },
    {
      from: [1.9, -1.25, 0.25] as [number, number, number],
      to: [-2.1, -1.2, 0.2] as [number, number, number],
      mid: [0, -1.65, 0.55] as [number, number, number],
      color: '#10b981',
    },
  ];

  return (
    <div ref={containerRef} className="hr-hero-3d-wrapper">
      <SceneErrorBoundary
        fallback={
          <SceneFallback
            selectedId={selectedId}
            onSelect={setSelectedId}
            reason="Static architecture view active (3D renderer fallback)."
          />
        }
      >
        <div className="hr-hero-canvas-box">
          <Canvas
            dpr={isMobile ? [1, 1.2] : [1, 1.5]}
            camera={{ position: [0, 0.2, 6.4], fov: 44 }}
            frameloop={inView ? 'always' : 'never'}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          >
            <ambientLight intensity={isDark ? 0.55 : 0.85} />
            <directionalLight position={[5, 6, 5]} intensity={isDark ? 1.1 : 1.3} />
            <pointLight position={[-4, -2, 3]} intensity={0.8} color="#6366f1" />
            <pointLight position={[4, 2, 2]} intensity={0.6} color="#8b5cf6" />

            <CameraRig />

            <Sparkles
              count={isMobile ? 16 : 36}
              scale={7}
              size={1.6}
              speed={0.25}
              color={isDark ? '#818cf8' : '#4f46e5'}
              opacity={isDark ? 0.55 : 0.35}
            />

            <ConnectionLines nodes={segments} isDark={isDark} />
            <EventParticles segments={segments} particlesPerSegment={isMobile ? 1 : 2} />

            <HookRelayCore
              isDark={isDark}
              selected={selectedId === 'core'}
              onSelect={() => setSelectedId('core')}
            />

            <NetworkNode
              position={[-2.6, 1.1, -0.3]}
              label="Receiver"
              color="#38bdf8"
              isDark={isDark}
              selected={selectedId === 'receiver'}
              onSelect={() => setSelectedId('receiver')}
            />
            <NetworkNode
              position={[2.4, 1.0, -0.2]}
              label="BullMQ"
              color="#8b5cf6"
              isDark={isDark}
              selected={selectedId === 'queue'}
              onSelect={() => setSelectedId('queue')}
            />
            <NetworkNode
              position={[1.9, -1.25, 0.25]}
              label="Worker"
              color="#6366f1"
              isDark={isDark}
              selected={selectedId === 'worker'}
              onSelect={() => setSelectedId('worker')}
            />
            <NetworkNode
              position={[-2.1, -1.2, 0.2]}
              label="Destination"
              color="#10b981"
              isDark={isDark}
              selected={selectedId === 'destination'}
              onSelect={() => setSelectedId('destination')}
            />
          </Canvas>
        </div>

        <div className="hr-scene-info-card">
          <div className="hr-scene-node-pills">
            {ARCHITECTURE_NODES.map((n) => (
              <button
                key={n.id}
                type="button"
                className={`hr-scene-pill ${selectedId === n.id ? 'active' : ''}`}
                onClick={() => setSelectedId(n.id)}
              >
                {n.label}
              </button>
            ))}
          </div>
          <strong>{selectedNode.title}</strong>
          <p>{selectedNode.description}</p>
        </div>
      </SceneErrorBoundary>
    </div>
  );
};

export default HeroScene;
