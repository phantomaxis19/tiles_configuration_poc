import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import Loader from './components/Loader.jsx';
import ShowroomScene from './scene/ShowroomScene.jsx';
import TileConfigurator from './components/TileConfigurator.jsx';

function CinematicIntro({ isLoaded, controlsRef }) {
  const { camera } = useThree();
  const animatingRef = useRef(false);
  
  // Collinear starting and target positions
  const startPos = new THREE.Vector3(7.88, 3.31, -6.80);
  const endPos = new THREE.Vector3(5.64, 2.61, -4.86);
  const targetVal = new THREE.Vector3(0.05, 0.85, -0.02);

  useEffect(() => {
    if (isLoaded) {
      // 1. Instantly set camera to the far panoramic start position
      camera.position.copy(startPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetVal);
        controlsRef.current.enabled = false; // Lock OrbitControls during the cinematic transition
        controlsRef.current.update();
      }
      animatingRef.current = true;
    }
  }, [isLoaded, camera, controlsRef]);

  useFrame((state, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;

    // 2. Hardware-accelerated, frame-rate independent dampening (smooth organic landing)
    // We damp X, Y, Z based on delta-time to guarantee identical speed across 60Hz, 90Hz, and 120Hz screens
    camera.position.x = THREE.MathUtils.damp(camera.position.x, endPos.x, 2.8, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, endPos.y, 2.8, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, endPos.z, 2.8, delta);

    controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, targetVal.x, 2.8, delta);
    controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, targetVal.y, 2.8, delta);
    controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, targetVal.z, 2.8, delta);

    controlsRef.current.update();

    // 3. Check distance to final target. Once close, lock position and hand controls back to user.
    const dist = camera.position.distanceTo(endPos);
    if (dist < 0.015) {
      camera.position.copy(endPos);
      controlsRef.current.target.copy(targetVal);
      controlsRef.current.enabled = true;
      controlsRef.current.update();
      animatingRef.current = false;
      console.log("Cinematic intro completed. OrbitControls engaged smoothly.");
    }
  });

  return null;
}

// ── Method A: Real-Time Debug Camera Position Logger ──
function DebugLogger({ controlsRef, onUserInteract }) {
  const { camera } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    let isInteracting = false;
    
    const handleStart = () => {
      isInteracting = true;
    };
    
    const handleEnd = () => {
      isInteracting = false;
    };

    const handleChange = () => {
      console.log(
        `POS: [${camera.position.x.toFixed(2)}, ${camera.position.y.toFixed(2)}, ${camera.position.z.toFixed(2)}] | TGT: [${controls.target.x.toFixed(2)}, ${controls.target.y.toFixed(2)}, ${controls.target.z.toFixed(2)}]`
      );
      if (isInteracting && onUserInteract) {
        onUserInteract();
      }
    };

    controls.addEventListener('start', handleStart);
    controls.addEventListener('end', handleEnd);
    controls.addEventListener('change', handleChange);
    
    return () => {
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('end', handleEnd);
      controls.removeEventListener('change', handleChange);
    };
  }, [controlsRef, camera, onUserInteract]);

  return null;
}

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isNightMode, setIsNightMode] = useState(false);
  const [wallTileConfig, setWallTileConfig] = useState({
    tileWidth: 0.6,
    tileHeight: 1.2,
    groutWidth: 0.003,
    groutColor: [0.29, 0.29, 0.29],
    layout: 'brick',
    textureSet: 'white',
  });
  const [floorTileConfig, setFloorTileConfig] = useState({
    tileWidth: 0.6,
    tileHeight: 0.6,
    groutWidth: 0.002,
    groutColor: [0.29, 0.29, 0.29],
    layout: 'grid',
    textureSet: 'brown',
  });
  const [activePreset, setActivePreset] = useState('Panoramic');
  const controlsRef = useRef(null);

  const presets = [
    {
      name: 'Panoramic',
      pos: [5.64, 2.61, -4.86],
      lookAt: [0.05, 0.85, -0.02]
    },
    {
      name: 'Wall Spec',
      pos: [3.16, 2.22, -1.95],
      lookAt: [-1.48, 1.48, 0.52]
    },
    {
      name: 'Floor Spec',
      pos: [4.82, 1.95, -3.88],
      lookAt: [0.22, 0.38, -0.22]
    },
    {
      name: 'Vanity Spec',
      pos: [3.12, 1.82, -4.12],
      lookAt: [-0.82, 1.22, -0.92]
    }
  ];

  const animateCamera = (preset) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object;

    // Temporarily lock OrbitControls to prevent collision during animation
    controls.enabled = false;
    setActivePreset(preset.name);

    gsap.to(camera.position, {
      x: preset.pos[0],
      y: preset.pos[1],
      z: preset.pos[2],
      duration: 1.8,
      ease: 'power3.inOut'
    });

    gsap.to(controls.target, {
      x: preset.lookAt[0],
      y: preset.lookAt[1],
      z: preset.lookAt[2],
      duration: 1.8,
      ease: 'power3.inOut',
      onUpdate: () => {
        controls.update();
      },
      onComplete: () => {
        controls.enabled = true;
      }
    });
  };

  const handleLoaderComplete = () => {
    setIsLoaded(true);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      
      {/* Typographic Luxury Loader Overlay */}
      <Loader onComplete={handleLoaderComplete} />

      {/* Floating Glassmorphic Mode Toggle UI */}
      {isLoaded && (
        <div style={{
          position: 'absolute',
          top: '24px',
          right: '24px',
          zIndex: 10,
          background: isNightMode ? 'rgba(20, 20, 21, 0.65)' : 'rgba(253, 251, 247, 0.65)',
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          border: isNightMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
          borderRadius: '100px',
          padding: '4px',
          display: 'flex',
          gap: '2px',
          boxShadow: isNightMode ? '0 10px 40px rgba(0,0,0,0.5)' : '0 10px 40px rgba(197, 160, 89, 0.06)',
          transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        }}>
          {/* Day Mode Button */}
          <button
            onClick={() => setIsNightMode(false)}
            style={{
              background: !isNightMode ? '#C5A059' : 'transparent',
              color: !isNightMode ? '#FAF8F5' : 'rgba(255, 255, 255, 0.45)',
              border: 'none',
              borderRadius: '100px',
              padding: '10px 24px',
              fontFamily: '"Outfit", sans-serif',
              fontSize: '11px',
              fontWeight: '600',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4"/>
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
            </svg>
            Day
          </button>

          {/* Night Mode Button */}
          <button
            onClick={() => setIsNightMode(true)}
            style={{
              background: isNightMode ? '#FF952B' : 'transparent',
              color: isNightMode ? '#101011' : 'rgba(10, 10, 10, 0.45)',
              border: 'none',
              borderRadius: '100px',
              padding: '10px 24px',
              fontFamily: '"Outfit", sans-serif',
              fontSize: '11px',
              fontWeight: '600',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
            </svg>
            Night
          </button>
        </div>
      )}

      {/* Floating Top Center Cinematic Camera Presets Panel */}
      {isLoaded && (
        <div style={{
          position: 'absolute',
          top: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          background: isNightMode ? 'rgba(20, 20, 21, 0.65)' : 'rgba(253, 251, 247, 0.65)',
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          border: isNightMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
          borderRadius: '100px',
          padding: '4px 6px',
          display: 'flex',
          gap: '4px',
          boxShadow: isNightMode ? '0 10px 40px rgba(0,0,0,0.5)' : '0 10px 40px rgba(197, 160, 89, 0.06)',
          transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        }}>
          {presets.map((preset) => {
            const active = activePreset === preset.name;
            return (
              <button
                key={preset.name}
                onClick={() => animateCamera(preset)}
                style={{
                  background: active ? '#C5A059' : 'transparent',
                  color: active ? (isNightMode ? '#101011' : '#FAF8F5') : (isNightMode ? 'rgba(255, 255, 255, 0.45)' : 'rgba(10, 10, 10, 0.45)'),
                  border: 'none',
                  borderRadius: '100px',
                  padding: '9px 18px',
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '10px',
                  fontWeight: '600',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                  outline: 'none',
                }}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Tile Configurator Panel */}
      {isLoaded && (
        <TileConfigurator
          wallTileConfig={wallTileConfig}
          onWallConfigChange={setWallTileConfig}
          floorTileConfig={floorTileConfig}
          onFloorConfigChange={setFloorTileConfig}
          isNightMode={isNightMode}
        />
      )}

      {/* High-Performance 3D WebGL Canvas */}
      <Canvas
        id="webgl-canvas"
        shadows
        dpr={[1, 1.5]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 100, position: [7.88, 3.31, -6.80] }}
      >
        {/* Dynamic Studio Backdrop (Warm Linen in Day / Deep Midnight Grey in Night) */}
        <color attach="background" args={[isNightMode ? '#101011' : '#FAF8F5']} />

        {/* Soft, photorealistic ambient lighting (Dynamic for Day/Night) */}
        {/* Night: low warm linen-white ambient simulating elegant indirect light scattered in a premium spa */}
        <ambientLight 
          intensity={isNightMode ? 0.08 : 0.5} 
          color={isNightMode ? '#FAF5EF' : '#FFFFFF'} 
        />
        
        {/* Soft key-light for architectural shadow depth (Dynamic for Day/Night) */}
        {/* Night: crisp, warm-white architectural halogen key light to showcase clean white marble and brass details */}
        <directionalLight
          position={isNightMode ? [5, 5, 2] : [4, 6, 4]}
          intensity={isNightMode ? 0.35 : 1.0}
          color={isNightMode ? '#FFF9F0' : '#FFFFFF'}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0001}
        />

        {/* 
          Studio / Bathroom environment mapping 
          Note: Background is NOT set to true. The HDRI is used ONLY for 
          gorgeous, hyperrealistic PBR reflections in marble and gold.
        */}
        <Environment 
          files="/modern_bathroom.hdr" // Loaded statically from public/
          blur={0.4} 
        />

        {/* The Bathroom room structure and baseline materials */}
        <ShowroomScene 
          isNightMode={isNightMode} 
          wallTileConfig={wallTileConfig} 
          floorTileConfig={floorTileConfig} 
        />

        {/*
          Bloom post-processing — always mounted.
          EffectComposer kills gl.toneMapping on mount, so we add a ToneMapping
          effect to restore ACES filmic tone mapping within the pipeline.
          Bloom intensity=0 in day mode effectively disables it without unmounting.
        */}
        <EffectComposer multisampling={8}>
          <Bloom
            luminanceThreshold={0.8}
            luminanceSmoothing={0.9}
            intensity={isNightMode ? 1.5 : 0}
            mipmapBlur
          />
          <ToneMapping />
        </EffectComposer>

        {/* Cinematic camera controller animation */}
        <CinematicIntro isLoaded={isLoaded} controlsRef={controlsRef} />

        {/* Real-time console camera debugger */}
        <DebugLogger controlsRef={controlsRef} onUserInteract={() => setActivePreset(null)} />

        {/* Orbit controls with dampened momentum for a luxury, fluid feel */}
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={12} // Increased to 12 to perfectly accommodate custom view spacing without clamping
          minPolarAngle={Math.PI * 0.1}
          maxPolarAngle={Math.PI * 0.55}
          target={[0.0, 0.8, 0.0]}
        />
      </Canvas>
    </div>
  );
}
