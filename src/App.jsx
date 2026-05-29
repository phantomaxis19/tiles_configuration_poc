import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import gsap from 'gsap';
import Loader from './components/Loader.jsx';
import ShowroomScene from './scene/ShowroomScene.jsx';

// ── Cinematic Intro Camera Controller ──
function CinematicIntro({ isLoaded, controlsRef }) {
  const { camera } = useThree();

  useEffect(() => {
    if (isLoaded && controlsRef.current) {
      // 1. Disable user controls during the opening animation to prevent glitches
      controlsRef.current.enabled = false;

      // 2. Set far panoramic starting point (sweeping wide angle)
      camera.position.set(7.88, 3.31, -6.80);
      controlsRef.current.target.set(0.05, 0.85, -0.02);
      controlsRef.current.update();

      // 3. GSAP Cinematic camera glide (Tuned for extremely smooth deceleration)
      gsap.to(camera.position, {
        x: 5.64,
        y: 2.61,
        z: -4.86,
        duration: 3.2,
        ease: 'power3.out', // Smooth single-direction deceleration
        onUpdate: () => {
          controlsRef.current.update();
        },
        onComplete: () => {
          // 4. Re-enable OrbitControls when fly-in completes
          controlsRef.current.enabled = true;
          console.log("Cinematic intro completed. OrbitControls engaged.");
        }
      });

      // 5. Keep target static during dolly zoom to ensure a pristine linear track
      gsap.to(controlsRef.current.target, {
        x: 0.05,
        y: 0.85,
        z: -0.02,
        duration: 3.2,
        ease: 'power3.out'
      });
    }
  }, [isLoaded, camera, controlsRef]);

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
