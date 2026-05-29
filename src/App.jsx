import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import Loader from './components/Loader.jsx';

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);

  // Callback triggered when theatrical loader finishes its transition
  const handleLoaderComplete = () => {
    setIsLoaded(true);
    console.log("Showroom fully loaded. Triggering scene intros...");
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      
      {/* Tygraphic Luxury Loader Overlay */}
      <Loader onComplete={handleLoaderComplete} />

      {/* High-Performance 3D WebGL Canvas */}
      <Canvas
        id="webgl-canvas"
        shadows
        dpr={[1, 1.5]} // Limit pixel density to 1.5 on high-DPI/mobile to protect GPU performance
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 100, position: [0, 1.5, 4.5] }}
      >
        {/* Soft, photorealistic ambient lighting */}
        <ambientLight intensity={0.4} />
        
        {/* Cinematic directional key-light casting soft shadows */}
        <directionalLight
          position={[5, 8, 5]}
          intensity={1.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0001}
        />

        {/* Studio / Bathroom environment mapping */}
        <Environment 
          files="/modern_bathroom.hdr" // Loaded statically from public
          background
          blur={0.4} 
        />

        {/* Orbit controls with damped momentum for luxury panning feel */}
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={8}
          minPolarAngle={Math.PI * 0.1}
          maxPolarAngle={Math.PI * 0.55}
          target={[0, 1, 0]}
        />
      </Canvas>
    </div>
  );
}
