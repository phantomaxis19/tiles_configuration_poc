import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import Loader from './components/Loader.jsx';
import ShowroomScene from './scene/ShowroomScene.jsx';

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
function DebugLogger({ controlsRef }) {
  const { camera } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const handleChange = () => {
      console.log(
        `POS: [${camera.position.x.toFixed(2)}, ${camera.position.y.toFixed(2)}, ${camera.position.z.toFixed(2)}] | TGT: [${controls.target.x.toFixed(2)}, ${controls.target.y.toFixed(2)}, ${controls.target.z.toFixed(2)}]`
      );
    };

    controls.addEventListener('change', handleChange);
    return () => controls.removeEventListener('change', handleChange);
  }, [controlsRef, camera]);

  return null;
}

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const controlsRef = useRef(null);

  const handleLoaderComplete = () => {
    setIsLoaded(true);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      
      {/* Typographic Luxury Loader Overlay */}
      <Loader onComplete={handleLoaderComplete} />

      {/* High-Performance 3D WebGL Canvas */}
      <Canvas
        id="webgl-canvas"
        shadows
        dpr={[1, 1.5]} // Limit pixel ratio to 1.5 on high-DPI screens for fluid 60fps mobile execution
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 100, position: [7.88, 3.31, -6.80] }}
      >
        {/* Clean, Solid Studio Backdrop (Eliminates distorted panoramic background images) */}
        <color attach="background" args={['#FAF8F5']} />

        {/* Soft, photorealistic ambient lighting */}
        <ambientLight intensity={0.5} />
        
        {/* Soft key-light for architectural shadow depth */}
        <directionalLight
          position={[4, 6, 4]}
          intensity={1.0}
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
        <ShowroomScene />

        {/* Cinematic camera controller animation */}
        <CinematicIntro isLoaded={isLoaded} controlsRef={controlsRef} />

        {/* Real-time console camera debugger */}
        <DebugLogger controlsRef={controlsRef} />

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
