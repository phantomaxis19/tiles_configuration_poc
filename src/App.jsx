import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import Loader from './components/Loader.jsx';
import ShowroomScene from './scene/ShowroomScene.jsx';
import TileConfigurator from './components/TileConfigurator.jsx';

function CinematicIntro({ isLoaded, controlsRef }) {
  const { camera, size } = useThree();
  const animatingRef = useRef(false);
  const hasTriggeredRef = useRef(false);
  
  // Base desktop camera preset coordinates
  const baseStart = new THREE.Vector3(7.88, 3.31, -6.80);
  const baseEnd = new THREE.Vector3(5.64, 2.61, -4.86);
  const targetVal = new THREE.Vector3(0.05, 0.85, -0.02);

  // Compute responsive camera positions dynamically based on screen aspect ratio
  const startPos = useMemo(() => {
    const p = baseStart.clone();
    const aspect = size.width / size.height;
    if (aspect < 1.35) {
      const dir = p.clone().sub(targetVal);
      const scale = Math.max(1.0, Math.min(1.70, 0.72 / aspect + 0.15));
      p.copy(targetVal).addScaledVector(dir, scale);
    }
    return p;
  }, [size.width, size.height]);

  const endPos = useMemo(() => {
    const p = baseEnd.clone();
    const aspect = size.width / size.height;
    if (aspect < 1.35) {
      const dir = p.clone().sub(targetVal);
      const scale = Math.max(1.0, Math.min(1.70, 0.72 / aspect + 0.15));
      p.copy(targetVal).addScaledVector(dir, scale);
    }
    return p;
  }, [size.width, size.height]);

  useEffect(() => {
    if (isLoaded && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      camera.position.copy(startPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetVal);
        controlsRef.current.enabled = false;
        controlsRef.current.enableDamping = false; // Disable damping temporarily to prevent conflicts
        controlsRef.current.update();
      }
      animatingRef.current = true;
    }
  }, [isLoaded, camera, controlsRef, startPos]);

  useFrame((state, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, endPos.x, 2.8, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, endPos.y, 2.8, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, endPos.z, 2.8, delta);

    controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, targetVal.x, 2.8, delta);
    controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, targetVal.y, 2.8, delta);
    controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, targetVal.z, 2.8, delta);

    controlsRef.current.update();

    const dist = camera.position.distanceTo(endPos);
    if (dist < 0.015) {
      camera.position.copy(endPos);
      controlsRef.current.target.copy(targetVal);
      controlsRef.current.enabled = true;
      controlsRef.current.enableDamping = true; // Re-enable damping for smooth orbit operations
      controlsRef.current.update();
      animatingRef.current = false;
      console.log("Cinematic intro completed. OrbitControls engaged smoothly.");
    }
  });

  return null;
}

function ResponsiveCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / size.height;
    if (aspect < 1.0) {
      // Portrait mobile devices: increase FOV to fit the room horizontally
      camera.fov = Math.min(65, 40 + (1.0 - aspect) * 35);
    } else if (aspect < 1.35) {
      // Square/tablet devices: slightly wider FOV
      camera.fov = Math.min(50, 40 + (1.35 - aspect) * 20);
    } else {
      // Widescreen desktop: default perfect cinematic FOV
      camera.fov = 40;
    }
    camera.updateProjectionMatrix();
  }, [size.width, size.height, camera]);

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
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [isNightMode, setIsNightMode] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 600);
  const [isTablet, setIsTablet] = useState(window.innerWidth >= 600 && window.innerWidth < 960);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 600);
      setIsTablet(window.innerWidth >= 600 && window.innerWidth < 960);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      const timer = setTimeout(() => {
        setLoaderVisible(false);
      }, 3000); // 3 seconds matches the GSAP luxury lift transition timeline perfectly
      return () => clearTimeout(timer);
    }
  }, [isLoaded]);
  
  const [wallTileConfig, setWallTileConfig] = useState({
    tileWidth: 0.6,
    tileHeight: 1.2,
    groutWidth: 0.003,
    groutColor: [0.29, 0.29, 0.29],
    layout: 'brick',
    textureSet: 'white',
    textureLeft: 'white',
    textureBackLeft: 'white',
    textureBackRight: 'white',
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
  const [showExportModal, setShowExportModal] = useState(false);
  const [capturedScreenshot, setCapturedScreenshot] = useState(null);
  const [showDimensions, setShowDimensions] = useState(false);
  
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

    controls.enabled = false;
    controls.enableDamping = false; // Disable damping temporarily during cinematic sweep to prevent conflict stutters
    setActivePreset(preset.name);

    // Calculate responsive camera position vector on portrait screens (aspect < 1.0)
    const aspect = window.innerWidth / window.innerHeight;
    let targetX = preset.pos[0];
    let targetY = preset.pos[1];
    let targetZ = preset.pos[2];

    if (aspect < 1.35) {
      const dx = preset.pos[0] - preset.lookAt[0];
      const dy = preset.pos[1] - preset.lookAt[1];
      const dz = preset.pos[2] - preset.lookAt[2];
      
      const scale = Math.max(1.0, Math.min(1.70, 0.72 / aspect + 0.15));
      targetX = preset.lookAt[0] + dx * scale;
      targetY = preset.lookAt[1] + dy * scale;
      targetZ = preset.lookAt[2] + dz * scale;
    }

    gsap.to(camera.position, {
      x: targetX,
      y: targetY,
      z: targetZ,
      duration: 1.8,
      ease: 'power2.inOut'
    });

    gsap.to(controls.target, {
      x: preset.lookAt[0],
      y: preset.lookAt[1],
      z: preset.lookAt[2],
      duration: 1.8,
      ease: 'power2.inOut',
      onUpdate: () => {
        controls.update();
      },
      onComplete: () => {
        controls.enabled = true;
        controls.enableDamping = true; // Re-enable dampings for smooth interactive orbit rotation
        controls.update();
      }
    });
  };

  const handleLoaderComplete = () => {
    setIsLoaded(true);
  };

  // ── Capture and Open Export Modal ──
  const handleExportTrigger = () => {
    const canvas = document.querySelector('#webgl-canvas canvas') || document.querySelector('canvas');
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      setCapturedScreenshot(dataUrl);
      setShowExportModal(true);
    }
  };

  // ── Download PNG image directly ──
  const downloadPng = () => {
    if (!capturedScreenshot) return;
    const link = document.createElement('a');
    link.download = `orientbell-showroom-design-${Date.now()}.png`;
    link.href = capturedScreenshot;
    link.click();
  };

  // ── Trigger Print for Spec Sheet (Save as PDF) ──
  const printPdf = () => {
    setShowExportModal(false);
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const getGroutColorName = (rgb) => {
    if (rgb[0] > 0.9) return 'Ivory White';
    if (rgb[0] > 0.8) return 'Warm Cream';
    if (rgb[0] > 0.6) return 'Soft Gold';
    return 'Charcoal Grey';
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      
      {/* Typographic Luxury Loader Overlay */}
      {loaderVisible && <Loader onComplete={handleLoaderComplete} />}

      {/* Floating Dynamic CAD Bounding Measurement Ruler Button */}
      {isLoaded && (
        <button
          onClick={() => setShowDimensions(!showDimensions)}
          style={{
            position: 'absolute',
            top: isMobile ? '16px' : '24px',
            left: (isMobile || isTablet) ? (isMobile ? '16px' : '20px') : 'auto',
            right: (isMobile || isTablet) ? 'auto' : '240px',
            zIndex: 10,
            width: isMobile ? '38px' : '42px',
            height: isMobile ? '38px' : '42px',
            borderRadius: '50%',
            background: showDimensions 
              ? '#C5A059' 
              : (isNightMode ? 'rgba(20, 20, 21, 0.65)' : 'rgba(253, 251, 247, 0.65)'),
            backdropFilter: 'blur(20px) saturate(160%)',
            WebkitBackdropFilter: 'blur(20px) saturate(160%)',
            border: isNightMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
            color: showDimensions
              ? '#FAF8F5'
              : (isNightMode ? 'rgba(255, 255, 255, 0.85)' : '#2C2520'),
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: isNightMode ? '0 10px 40px rgba(0,0,0,0.5)' : '0 10px 40px rgba(197, 160, 89, 0.06)',
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            outline: 'none',
          }}
          title="Toggle live CAD dimension guidelines"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.3 8.7L8.7 21.3c-1 1-2.5 1-3.4 0l-2.6-2.6c-1-1-1-2.5 0-3.4L15.3 2.7c1-1 2.5-1 3.4 0l2.6 2.6c1 1 1 2.5 0 3.4z"/>
            <path d="m9.8 6.6 1.4 1.4m-2.8 2.8 1.4 1.4m-2.8 2.8 1.4 1.4m-2.8 2.8 1.4 1.4"/>
          </svg>
        </button>
      )}

      {/* Floating Glassmorphic Mode Toggle UI */}
      {isLoaded && (
        <div style={{
          position: 'absolute',
          top: isMobile ? '16px' : '24px',
          right: isMobile ? '16px' : '24px',
          zIndex: 10,
          background: isNightMode ? 'rgba(20, 20, 21, 0.65)' : 'rgba(253, 251, 247, 0.65)',
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          border: isNightMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
          borderRadius: '100px',
          padding: isMobile ? '3px' : '4px',
          display: 'flex',
          gap: '2px',
          boxShadow: isNightMode ? '0 10px 40px rgba(0,0,0,0.5)' : '0 10px 40px rgba(197, 160, 89, 0.06)',
          transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        }}>
          <button
            onClick={() => setIsNightMode(false)}
            style={{
              background: !isNightMode ? '#C5A059' : 'transparent',
              color: !isNightMode ? '#FAF8F5' : 'rgba(255, 255, 255, 0.45)',
              border: 'none',
              borderRadius: '100px',
              padding: isMobile ? '7px 16px' : '10px 24px',
              fontFamily: '"Outfit", sans-serif',
              fontSize: isMobile ? '10px' : '11px',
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

          <button
            onClick={() => setIsNightMode(true)}
            style={{
              background: isNightMode ? '#FF952B' : 'transparent',
              color: isNightMode ? '#101011' : 'rgba(10, 10, 10, 0.45)',
              border: 'none',
              borderRadius: '100px',
              padding: isMobile ? '7px 16px' : '10px 24px',
              fontFamily: '"Outfit", sans-serif',
              fontSize: isMobile ? '10px' : '11px',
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
          top: (isMobile || isTablet) ? '82px' : '24px',
          left: '50%',
          transform: `translateX(-50%) ${(isMobile || isTablet) ? 'scale(0.85)' : 'scale(1)'}`,
          zIndex: 10,
          background: isNightMode ? 'rgba(20, 20, 21, 0.65)' : 'rgba(253, 251, 247, 0.65)',
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          border: isNightMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
          borderRadius: '100px',
          padding: (isMobile || isTablet) ? '3px 4px' : '4px 6px',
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
                  padding: (isMobile || isTablet) ? '7px 12px' : '9px 18px',
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: (isMobile || isTablet) ? '9px' : '10px',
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
          onExportClick={handleExportTrigger}
        />
      )}

      {/* Glassmorphic Central Export Format Selection Modal */}
      {showExportModal && capturedScreenshot && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(16, 16, 17, 0.65)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          <div style={{
            background: isNightMode ? '#18181A' : '#FAF8F5',
            border: isNightMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(197, 160, 89, 0.2)',
            borderRadius: '20px',
            padding: '32px 28px',
            width: '460px',
            maxWidth: '90vw',
            boxShadow: '0 24px 60px rgba(0,0,0,0.4)',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center'
          }}>
            {/* Close Button */}
            <button 
              onClick={() => setShowExportModal(false)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'transparent',
                border: 'none',
                color: isNightMode ? 'rgba(255,255,255,0.4)' : '#7E7368',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>

            {/* Header */}
            <h2 style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: '24px',
              fontWeight: 300,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: isNightMode ? '#FFFFFF' : '#2C2520',
              margin: '0 0 6px 0'
            }}>Export Design</h2>
            
            <p style={{
              fontFamily: '"Outfit", sans-serif',
              fontSize: '11px',
              color: isNightMode ? 'rgba(255,255,255,0.45)' : '#7E7368',
              margin: '0 0 24px 0',
              letterSpacing: '0.04em'
            }}>
              Choose your preferred premium export layout format
            </p>

            {/* Viewport Micro Preview */}
            <div style={{
              width: '100%',
              height: '140px',
              borderRadius: '8px',
              border: isNightMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(197,160,89,0.1)',
              background: isNightMode ? '#101011' : '#F4F1EA',
              padding: '6px',
              boxSizing: 'border-box',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <img 
                src={capturedScreenshot} 
                alt="Design spec preview" 
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  borderRadius: '4px'
                }}
              />
            </div>

            {/* Selection Options Row */}
            <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
              
              {/* Option A: Image Download */}
              <div 
                onClick={downloadPng}
                style={{
                  flex: 1,
                  background: isNightMode ? 'rgba(255,255,255,0.03)' : 'rgba(197, 160, 89, 0.03)',
                  border: isNightMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
                  borderRadius: '12px',
                  padding: '20px 14px',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.borderColor = '#C5A059';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = isNightMode ? 'rgba(255,255,255,0.08)' : 'rgba(197, 160, 89, 0.15)';
                }}
              >
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'rgba(197, 160, 89, 0.1)',
                  color: '#C5A059',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '12px'
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                </div>
                <div style={{ fontFamily: '"Outfit", sans-serif', fontSize: '11px', fontWeight: 700, color: isNightMode ? '#FFFFFF' : '#2C2520', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>PNG Render</div>
                <div style={{ fontFamily: '"Outfit", sans-serif', fontSize: '9px', color: isNightMode ? 'rgba(255,255,255,0.35)' : '#7E7368', letterSpacing: '0.02em', lineHeight: '1.4' }}>Direct high-resolution screenshot image download</div>
              </div>

              {/* Option B: printable Spec Sheet PDF Exporter */}
              <div 
                onClick={printPdf}
                style={{
                  flex: 1,
                  background: isNightMode ? 'rgba(255,255,255,0.03)' : 'rgba(197, 160, 89, 0.03)',
                  border: isNightMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
                  borderRadius: '12px',
                  padding: '20px 14px',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.borderColor = '#C5A059';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = isNightMode ? 'rgba(255,255,255,0.08)' : 'rgba(197, 160, 89, 0.15)';
                }}
              >
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'rgba(197, 160, 89, 0.1)',
                  color: '#C5A059',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '12px'
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                    <polyline points="10 9 9 9 8 9"/>
                  </svg>
                </div>
                <div style={{ fontFamily: '"Outfit", sans-serif', fontSize: '11px', fontWeight: 700, color: isNightMode ? '#FFFFFF' : '#2C2520', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>PDF Spec Sheet</div>
                <div style={{ fontFamily: '"Outfit", sans-serif', fontSize: '9px', color: isNightMode ? 'rgba(255,255,255,0.35)' : '#7E7368', letterSpacing: '0.02em', lineHeight: '1.4' }}>Vector-crisp printable design spec brochure invoice</div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ── Render Spec Sheet outside #root using React Portal ── */}
      {capturedScreenshot && createPortal(
        <div id="print-spec-sheet" style={{
          fontFamily: '"Outfit", sans-serif',
          color: '#2C2520',
          padding: '20px',
          boxSizing: 'border-box'
        }}>
          {/* Header Row */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #2C2520',
            paddingBottom: '12px',
            marginBottom: '20px'
          }}>
            <div>
              <h1 style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: '28px',
                fontWeight: 300,
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                margin: 0,
                color: '#2C2520',
                lineHeight: '1'
              }}>Orientbell</h1>
              <p style={{
                fontFamily: '"Outfit", sans-serif',
                fontSize: '9px',
                fontWeight: 600,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                margin: '4px 0 0 0',
                color: '#7E7368'
              }}>3D Design Spec Sheet</p>
            </div>
            <div style={{
              fontFamily: '"Outfit", sans-serif',
              fontSize: '9px',
              color: '#7E7368',
              letterSpacing: '0.05em',
              textAlign: 'right'
            }}>
              Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>

          {/* Two-Column Layout Wrapper */}
          <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', marginBottom: '20px' }}>
            
            {/* Left Side: Screenshot Render (Compact Box) */}
            <div style={{
              flex: '1.2',
              border: '1px solid rgba(0,0,0,0.06)',
              background: '#FAF8F5',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxSizing: 'border-box'
            }}>
              <img 
                src={capturedScreenshot} 
                alt="Design Spec" 
                style={{
                  width: '100%',
                  maxHeight: '320px',
                  objectFit: 'contain',
                  borderRadius: '4px'
                }}
              />
            </div>

            {/* Right Side: Specifications Stacked Vertically & Neatly */}
            <div style={{
              flex: '0.8',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxSizing: 'border-box'
            }}>
              
              {/* Wall Tile Specifications */}
              <div 
                className="print-avoid-break"
                style={{
                  border: '1px solid rgba(197, 160, 89, 0.15)',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  background: '#FAF8F5'
                }}
              >
                <h3 style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#C5A059',
                  margin: '0 0 8px 0',
                  borderBottom: '1px solid rgba(197, 160, 89, 0.2)',
                  paddingBottom: '4px'
                }}>Wall Tile Specifications</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
                  <tbody>
                    {[
                      ...(wallTileConfig.textureLeft === wallTileConfig.textureBackLeft && wallTileConfig.textureBackLeft === wallTileConfig.textureBackRight
                        ? [['Material (All Walls)', (wallTileConfig.textureLeft || 'white').toUpperCase()]]
                        : [
                            ['Material (Left Wall)', (wallTileConfig.textureLeft || 'white').toUpperCase()],
                            ['Material (Back-Left)', (wallTileConfig.textureBackLeft || 'white').toUpperCase()],
                            ['Material (Back-Right)', (wallTileConfig.textureBackRight || 'white').toUpperCase()],
                          ]),
                      ['Tile Size', `${wallTileConfig.tileWidth * 1000}×${wallTileConfig.tileHeight * 1000} mm`],
                      ['Grout Width', `${wallTileConfig.groutWidth * 1000} mm`],
                      ['Grout Color', getGroutColorName(wallTileConfig.groutColor)],
                      ['Layout', wallTileConfig.layout.toUpperCase()]
                    ].map(([label, val]) => (
                      <tr key={label} style={{ borderBottom: '1px solid rgba(0,0,0,0.03)' }}>
                        <td style={{ padding: '4px 0', fontWeight: 500, color: '#7E7368' }}>{label}</td>
                        <td style={{ padding: '4px 0', fontWeight: 600, color: '#2C2520', textAlign: 'right' }}>{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Floor Tile Specifications */}
              <div 
                className="print-avoid-break"
                style={{
                  border: '1px solid rgba(197, 160, 89, 0.15)',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  background: '#FAF8F5'
                }}
              >
                <h3 style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#C5A059',
                  margin: '0 0 8px 0',
                  borderBottom: '1px solid rgba(197, 160, 89, 0.2)',
                  paddingBottom: '4px'
                }}>Floor Tile Specifications</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
                  <tbody>
                    {[
                      ['Material', floorTileConfig.textureSet.toUpperCase()],
                      ['Tile Size', `${floorTileConfig.tileWidth * 1000}×${floorTileConfig.tileHeight * 1000} mm`],
                      ['Grout Width', `${floorTileConfig.groutWidth * 1000} mm`],
                      ['Grout Color', getGroutColorName(floorTileConfig.groutColor)],
                      ['Layout', floorTileConfig.layout.toUpperCase()]
                    ].map(([label, val]) => (
                      <tr key={label} style={{ borderBottom: '1px solid rgba(0,0,0,0.03)' }}>
                        <td style={{ padding: '4px 0', fontWeight: 500, color: '#7E7368' }}>{label}</td>
                        <td style={{ padding: '4px 0', fontWeight: 600, color: '#2C2520', textAlign: 'right' }}>{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          </div>

          {/* Footer Branding */}
          <div style={{
            borderTop: '1px solid rgba(0,0,0,0.08)',
            paddingTop: '10px',
            textAlign: 'center',
            fontSize: '8px',
            color: '#A69B8E',
            fontFamily: '"Outfit", sans-serif',
            letterSpacing: '0.05em'
          }}>
            Showroom visualizer powered by Axiom 3D Engine. All specifications are dynamically calculated.
          </div>
        </div>,
        document.body
      )}

      {/* High-Performance 3D WebGL Canvas */}
      <Canvas
        id="webgl-canvas"
        shadows
        dpr={[1, 1.5]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 100, position: [7.88, 3.31, -6.80] }}
      >
        <color attach="background" args={[isNightMode ? '#101011' : '#FAF8F5']} />

        <ambientLight 
          intensity={isNightMode ? 0.08 : 0.5} 
          color={isNightMode ? '#FAF5EF' : '#FFFFFF'} 
        />
        
        <directionalLight
          position={isNightMode ? [5, 5, 2] : [4, 6, 4]}
          intensity={isNightMode ? 0.35 : 1.0}
          color={isNightMode ? '#FFF9F0' : '#FFFFFF'}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0001}
        />

        <Environment 
          files="/modern_bathroom.hdr"
          blur={0.4} 
        />

        <ShowroomScene 
          isNightMode={isNightMode} 
          wallTileConfig={wallTileConfig} 
          floorTileConfig={floorTileConfig} 
          showDimensions={showDimensions}
        />

        <EffectComposer multisampling={8}>
          <Bloom
            luminanceThreshold={0.8}
            luminanceSmoothing={0.9}
            intensity={isNightMode ? 1.5 : 0}
            mipmapBlur
          />
          <ToneMapping />
        </EffectComposer>

        <ResponsiveCamera />
        <CinematicIntro isLoaded={isLoaded} controlsRef={controlsRef} />

        <DebugLogger controlsRef={controlsRef} onUserInteract={() => setActivePreset(null)} />

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={12}
          minPolarAngle={Math.PI * 0.1}
          maxPolarAngle={Math.PI * 0.55}
          target={[0.0, 0.8, 0.0]}
        />
      </Canvas>
    </div>
  );
}
