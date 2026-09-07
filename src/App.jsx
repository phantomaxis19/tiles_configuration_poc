import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useThree, invalidate as globalInvalidate } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import Loader from './components/Loader.jsx';
import ShowroomScene from './scene/ShowroomScene.jsx';
import TileConfigurator from './components/TileConfigurator.jsx';

function CinematicIntro({ startCinematic, controlsRef, cameraTweenRef }) {
  const { camera, size, invalidate } = useThree();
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

  // Instantly position camera at startPos on mount/resize to prevent post-loader snaps
  useLayoutEffect(() => {
    camera.position.copy(startPos);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.copy(targetVal);
      controls.update();
    }
    invalidate();
  }, [camera, startPos, controlsRef, invalidate]);

  useEffect(() => {
    if (startCinematic && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      camera.position.copy(startPos);
      
      const controls = controlsRef.current;
      if (controls) {
        controls.target.copy(targetVal);
        controls.enabled = false;
        controls.enableDamping = false; // Disable damping temporarily during entrance sweep
        controls.update();

        // Mathematically unified single state object to guarantee perfect synchronization
        const animState = {
          posX: camera.position.x,
          posY: camera.position.y,
          posZ: camera.position.z,
          tarX: controls.target.x,
          tarY: controls.target.y,
          tarZ: controls.target.z
        };

        cameraTweenRef.current = gsap.to(animState, {
          posX: endPos.x,
          posY: endPos.y,
          posZ: endPos.z,
          tarX: targetVal.x,
          tarY: targetVal.y,
          tarZ: targetVal.z,
          duration: 2.2,
          ease: 'power2.inOut',
          onUpdate: () => {
            camera.position.set(animState.posX, animState.posY, animState.posZ);
            controls.target.set(animState.tarX, animState.tarY, animState.tarZ);
            controls.update();
            invalidate(); // Guarantee R3F frame draw on every tick of the transition
          },
          onComplete: () => {
            controls.enabled = true;
            controls.enableDamping = true; // Re-engage smooth damping for interactive rotation
            controls.update();
            cameraTweenRef.current = null;
            console.log("Cinematic intro completed smoothly via unified GSAP tween.");
          }
        });
      }
    }
  }, [startCinematic, camera, controlsRef, startPos, endPos, cameraTweenRef, invalidate]);

  return null;
}

function ResponsiveCamera() {
  const { camera, size, invalidate } = useThree();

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
    invalidate();
  }, [size.width, size.height, camera, invalidate]);

  return null;
}


// ── Cinematic Camera Preset Positions (module-level constant) ──
const presets = [
  { name: 'Panoramic',   pos: [5.64, 2.61, -4.86], lookAt: [0.05, 0.85, -0.02] },
  { name: 'Wall Spec',   pos: [3.16, 2.22, -1.95], lookAt: [-1.48, 1.48, 0.52]  },
  { name: 'Floor Spec',  pos: [4.82, 1.95, -3.88], lookAt: [0.22, 0.38, -0.22]  },
  { name: 'Vanity Spec', pos: [3.12, 1.82, -4.12], lookAt: [-0.82, 1.22, -0.92] },
];

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [startCinematic, setStartCinematic] = useState(false);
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
      }, 200); // 200ms unmounts the loader instantly after it completes its vertical slide-up
      return () => clearTimeout(timer);
    }
  }, [isLoaded]);
  
  const [wallTileConfig, setWallTileConfig] = useState({
    tileWidth: 0.6,
    tileHeight: 1.2,
    groutWidth: 0.003,
    groutColor: [0.29, 0.29, 0.29],
    layout: 'brick',
    textureSet: 'brown',
    textureLeft: 'brown',
    textureBackLeft: 'brown',
    textureBackRight: 'brown',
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
  const [activeTab, onTabChange] = useState('wall'); // Lifted activeTab state for hotspot integration
  const [workflowActive, setWorkflowActive] = useState(false);
  const [workflowStep, setWorkflowStep] = useState(1);
  
  const controlsRef = useRef(null);
  const cameraTweenRef = useRef(null);

  const animateCamera = (preset) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object;

    // Kill any active GSAP tweens on camera/controls to prevent overlap conflicts or lingering callbacks
    if (cameraTweenRef.current) {
      cameraTweenRef.current.kill();
      cameraTweenRef.current = null;
    }

    controls.enabled = false;
    controls.enableDamping = false; // Disable damping temporarily during preset sweep to prevent conflicts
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

    // Unified transition state object to synchronize camera and controls perfectly in a single frame tick
    const animState = {
      posX: camera.position.x,
      posY: camera.position.y,
      posZ: camera.position.z,
      tarX: controls.target.x,
      tarY: controls.target.y,
      tarZ: controls.target.z
    };

    cameraTweenRef.current = gsap.to(animState, {
      posX: targetX,
      posY: targetY,
      posZ: targetZ,
      tarX: preset.lookAt[0],
      tarY: preset.lookAt[1],
      tarZ: preset.lookAt[2],
      duration: 1.8,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.position.set(animState.posX, animState.posY, animState.posZ);
        controls.target.set(animState.tarX, animState.tarY, animState.tarZ);
        controls.update();
        globalInvalidate(); // Force frame draw globally to prevent stuttering in demand mode
      },
      onComplete: () => {
        controls.enabled = true;
        controls.enableDamping = true; // Re-enable damping for smooth interactive orbit rotation
        controls.update();
        cameraTweenRef.current = null;
      }
    });
  };

  const handleHotspotClick = (type) => {
    if (type === 'wall') {
      onTabChange('wall');
      const wallPreset = presets.find(p => p.name === 'Wall Spec');
      if (wallPreset) animateCamera(wallPreset);
    } else if (type === 'floor') {
      onTabChange('floor');
      const floorPreset = presets.find(p => p.name === 'Floor Spec');
      if (floorPreset) animateCamera(floorPreset);
    } else if (type === 'vanity') {
      const vanityPreset = presets.find(p => p.name === 'Vanity Spec');
      if (vanityPreset) animateCamera(vanityPreset);
    }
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
    link.download = `anuj-tiles-showroom-design-${Date.now()}.png`;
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

  const calculateQuotation = () => {
    const leftWallArea = 5.56;
    const backLeftWallArea = 2.78;
    const backRightWallArea = 4.17;
    const floorArea = 10.5;

    const priceMap = {
      white: 950,
      brown: 850,
      mosaic: 1350
    };

    const leftWallPrice = priceMap[wallTileConfig.textureLeft || 'white'] || 950;
    const backLeftWallPrice = priceMap[wallTileConfig.textureBackLeft || 'white'] || 950;
    const backRightWallPrice = priceMap[wallTileConfig.textureBackRight || 'white'] || 950;
    const floorPrice = priceMap[floorTileConfig.textureSet || 'white'] || 950;

    const leftWallCost = leftWallArea * leftWallPrice;
    const backLeftWallCost = backLeftWallArea * backLeftWallPrice;
    const backRightWallCost = backRightWallArea * backRightWallPrice;
    const wallTileCost = leftWallCost + backLeftWallCost + backRightWallCost;
    const floorTileCost = floorArea * floorPrice;

    const totalArea = leftWallArea + backLeftWallArea + backRightWallArea + floorArea;
    const groutCost = totalArea * 0.5 * 120;

    const wallTileArea = wallTileConfig.tileWidth * wallTileConfig.tileHeight;
    const floorTileArea = floorTileConfig.tileWidth * floorTileConfig.tileHeight;

    const wallTileQty = Math.ceil(((leftWallArea + backLeftWallArea + backRightWallArea) / wallTileArea) * 1.10);
    const floorTileQty = Math.ceil((floorArea / floorTileArea) * 1.10);

    const subtotal = wallTileCost + floorTileCost + groutCost;
    const gstAmount = subtotal * 0.18;
    const netTotal = subtotal + gstAmount;

    return {
      leftWallCost,
      backLeftWallCost,
      backRightWallCost,
      wallTileCost,
      floorTileCost,
      groutCost,
      totalArea,
      wallTileQty,
      floorTileQty,
      subtotal,
      gstAmount,
      netTotal,
      prices: {
        leftWallUnit: leftWallPrice,
        backLeftWallUnit: backLeftWallPrice,
        backRightWallUnit: backRightWallPrice,
        floorUnit: floorPrice
      }
    };
  };

  const quote = calculateQuotation();

  return (
    <div style={{ width: '100vw', height: '100dvh', position: 'relative', overflow: 'hidden' }}>
      
      {/* Typographic Luxury Loader Overlay */}
      {loaderVisible && (
        <Loader 
          onRevealStart={() => setStartCinematic(true)} 
          onComplete={handleLoaderComplete} 
        />
      )}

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
            transition: 'background 0.4s cubic-bezier(0.45,0,0.55,1), color 0.4s cubic-bezier(0.45,0,0.55,1), box-shadow 0.4s cubic-bezier(0.45,0,0.55,1)',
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

      {/* Floating Dynamic Customer Design Tour Toggle Button */}
      {isLoaded && (
        <button
          onClick={() => {
            setWorkflowActive(!workflowActive);
            setWorkflowStep(1);
          }}
          style={{
            position: 'absolute',
            top: isMobile ? '16px' : '24px',
            left: (isMobile || isTablet) ? '64px' : 'auto',
            right: (isMobile || isTablet) ? 'auto' : '290px',
            zIndex: 10,
            width: isMobile ? '38px' : '42px',
            height: isMobile ? '38px' : '42px',
            borderRadius: '50%',
            background: workflowActive 
              ? '#C5A059' 
              : (isNightMode ? 'rgba(20, 20, 21, 0.65)' : 'rgba(253, 251, 247, 0.65)'),
            backdropFilter: 'blur(20px) saturate(160%)',
            WebkitBackdropFilter: 'blur(20px) saturate(160%)',
            border: isNightMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(197, 160, 89, 0.15)',
            color: workflowActive
              ? '#FAF8F5'
              : (isNightMode ? 'rgba(255, 255, 255, 0.85)' : '#2C2520'),
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: isNightMode ? '0 10px 40px rgba(0,0,0,0.5)' : '0 10px 40px rgba(197, 160, 89, 0.06)',
            transition: 'background 0.4s cubic-bezier(0.45,0,0.55,1), color 0.4s cubic-bezier(0.45,0,0.55,1), box-shadow 0.4s cubic-bezier(0.45,0,0.55,1)',
            outline: 'none',
          }}
          title="Toggle interactive design workflow guide"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="5 3 19 12 5 21 5 3"/>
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
          transition: 'background 0.5s cubic-bezier(0.45,0,0.55,1), border-color 0.5s cubic-bezier(0.45,0,0.55,1), box-shadow 0.5s cubic-bezier(0.45,0,0.55,1)',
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
              transition: 'background 0.4s cubic-bezier(0.45,0,0.55,1), color 0.4s cubic-bezier(0.45,0,0.55,1)',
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
              transition: 'background 0.4s cubic-bezier(0.45,0,0.55,1), color 0.4s cubic-bezier(0.45,0,0.55,1)',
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
          transition: 'background 0.5s cubic-bezier(0.45,0,0.55,1), border-color 0.5s cubic-bezier(0.45,0,0.55,1), box-shadow 0.5s cubic-bezier(0.45,0,0.55,1)',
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
                  transition: 'background 0.4s cubic-bezier(0.45,0,0.55,1), color 0.4s cubic-bezier(0.45,0,0.55,1)',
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
          activeTab={activeTab}
          onTabChange={onTabChange}
        />
      )}

      {/* Interactive Guided Customer Design Stepper Card */}
      {isLoaded && workflowActive && (
        <div style={{
          position: 'absolute',
          bottom: isMobile ? '16px' : '32px',
          right: isMobile ? '16px' : '32px',
          left: isMobile ? '16px' : 'auto',
          width: isMobile ? 'auto' : '320px',
          zIndex: 90,
          background: isNightMode ? 'rgba(20, 20, 21, 0.85)' : 'rgba(253, 251, 247, 0.85)',
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          border: isNightMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(197, 160, 89, 0.25)',
          borderRadius: '12px',
          padding: '16px',
          boxShadow: isNightMode ? '0 15px 45px rgba(0, 0, 0, 0.4)' : '0 15px 45px rgba(197, 160, 89, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          color: isNightMode ? '#FAF8F5' : '#2C2520',
          fontFamily: '"Outfit", sans-serif',
          transition: 'all 0.4s ease'
        }}>
          {/* Stepper Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.12em', color: '#C5A059', textTransform: 'uppercase' }}>
              Step {workflowStep} of 5: {workflowStep === 1 && "Explore Space"}
              {workflowStep === 2 && "Configure Wall"}
              {workflowStep === 3 && "Configure Floor"}
              {workflowStep === 4 && "Check Scales"}
              {workflowStep === 5 && "Export Specification"}
            </span>
            <button 
              onClick={() => {
                setWorkflowActive(false);
                setWorkflowStep(1);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: isNightMode ? 'rgba(255, 255, 255, 0.4)' : '#7E7368',
                cursor: 'pointer',
                padding: 0
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          {/* Step Instruction text */}
          <div style={{ fontSize: '11px', lineHeight: '1.5', color: isNightMode ? 'rgba(255, 255, 255, 0.75)' : '#7E7368' }}>
            {workflowStep === 1 && "Orbit the viewport to inspect the bathroom layout from different angles, or choose a starting camera perspective."}
            {workflowStep === 2 && "Customize the wall tiles. Select marble, stone, or mosaic finishes, and configure grout sizes or lay patterns."}
            {workflowStep === 3 && "Select tile materials and dimensions for the floor. Triplanar coordinates automatically align the patterns."}
            {workflowStep === 4 && "Toggle the live dynamic CAD measurement lines in the 3D viewport to verify physical scaling and proportions."}
            {workflowStep === 5 && "Download the high-resolution render image or print the dynamically generated quotation spec sheet PDF."}
          </div>

          {/* Stepper Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
            <button
              disabled={workflowStep === 1}
              onClick={() => setWorkflowStep(prev => prev - 1)}
              style={{
                background: 'transparent',
                border: 'none',
                color: workflowStep === 1 ? 'rgba(126, 115, 104, 0.3)' : '#C5A059',
                fontFamily: '"Outfit", sans-serif',
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                cursor: workflowStep === 1 ? 'not-allowed' : 'pointer'
              }}
            >
              Back
            </button>

            <button
              onClick={() => {
                if (workflowStep === 1) {
                  // Jump camera to Wall Spec and set tab to wall
                  const preset = presets.find(p => p.name === 'Wall Spec');
                  if (preset) animateCamera(preset);
                  onTabChange('wall');
                  setWorkflowStep(2);
                } else if (workflowStep === 2) {
                  // Jump camera to Floor Spec and set tab to floor
                  const preset = presets.find(p => p.name === 'Floor Spec');
                  if (preset) animateCamera(preset);
                  onTabChange('floor');
                  setWorkflowStep(3);
                } else if (workflowStep === 3) {
                  // Turn on dimensions
                  setShowDimensions(true);
                  setWorkflowStep(4);
                } else if (workflowStep === 4) {
                  // Trigger export modal
                  handleExportTrigger();
                  setWorkflowStep(5);
                } else {
                  // Finish
                  setWorkflowActive(false);
                  setWorkflowStep(1);
                }
              }}
              style={{
                background: '#C5A059',
                border: 'none',
                color: '#FAF8F5',
                borderRadius: '4px',
                padding: '6px 12px',
                fontFamily: '"Outfit", sans-serif',
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                cursor: 'pointer'
              }}
            >
              {workflowStep === 5 ? "Finish" : "Next Step"}
            </button>
          </div>
        </div>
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
          transition: 'opacity 0.4s cubic-bezier(0.45,0,0.55,1)'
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

            {/* Quotation Quick Estimates */}
            <div style={{
              width: '100%',
              background: isNightMode ? 'rgba(255,255,255,0.02)' : 'rgba(197, 160, 89, 0.04)',
              border: isNightMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(197, 160, 89, 0.15)',
              borderRadius: '8px',
              padding: '12px',
              boxSizing: 'border-box',
              marginBottom: '20px',
              textAlign: 'left'
            }}>
              <div style={{
                fontFamily: '"Outfit", sans-serif',
                fontSize: '9px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#C5A059',
                borderBottom: '1px solid rgba(197, 160, 89, 0.2)',
                paddingBottom: '4px',
                marginBottom: '8px'
              }}>Estimated Materials Quotation</div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: isNightMode ? 'rgba(255,255,255,0.7)' : '#7E7368' }}>
                  <span>Wall Tiles ({quote.wallTileQty} pcs with 10% buffer)</span>
                  <span style={{ fontWeight: 600, color: isNightMode ? '#FFF' : '#2C2520' }}>₹{Math.round(quote.wallTileCost).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: isNightMode ? 'rgba(255,255,255,0.7)' : '#7E7368' }}>
                  <span>Floor Tiles ({quote.floorTileQty} pcs with 10% buffer)</span>
                  <span style={{ fontWeight: 600, color: isNightMode ? '#FFF' : '#2C2520' }}>₹{Math.round(quote.floorTileCost).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: isNightMode ? 'rgba(255,255,255,0.7)' : '#7E7368' }}>
                  <span>Grout Binder (Est. {Math.round(quote.totalArea * 0.5)} kg)</span>
                  <span style={{ fontWeight: 600, color: isNightMode ? '#FFF' : '#2C2520' }}>₹{Math.round(quote.groutCost).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: isNightMode ? 'rgba(255,255,255,0.7)' : '#7E7368', borderTop: '1px dashed rgba(197,160,89,0.2)', paddingTop: '4px', marginTop: '2px' }}>
                  <span>Subtotal</span>
                  <span style={{ fontWeight: 600, color: isNightMode ? '#FFF' : '#2C2520' }}>₹{Math.round(quote.subtotal).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: isNightMode ? 'rgba(255,255,255,0.7)' : '#7E7368' }}>
                  <span>GST (18% building materials tax)</span>
                  <span style={{ fontWeight: 600, color: isNightMode ? '#FFF' : '#2C2520' }}>₹{Math.round(quote.gstAmount).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#C5A059', fontWeight: 700, borderTop: '1px solid rgba(197,160,89,0.3)', paddingTop: '4px', marginTop: '2px' }}>
                  <span>Estimated Total (Net Quote)</span>
                  <span>₹{Math.round(quote.netTotal).toLocaleString('en-IN')}</span>
                </div>
              </div>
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
                  transition: 'transform 0.3s cubic-bezier(0.45,0,0.55,1), border-color 0.3s cubic-bezier(0.45,0,0.55,1)',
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
                  transition: 'transform 0.3s cubic-bezier(0.45,0,0.55,1), border-color 0.3s cubic-bezier(0.45,0,0.55,1)',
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
              }}>Anuj Tiles</h1>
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

          {/* Full-Width Hero Screenshot Render (Quite Big) */}
          <div style={{
            width: '100%',
            border: '1px solid rgba(0,0,0,0.06)',
            background: '#FAF8F5',
            padding: '8px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            marginBottom: '20px'
          }}>
            <img 
              src={capturedScreenshot} 
              alt="Design Spec" 
              style={{
                width: '100%',
                maxHeight: '360px',
                objectFit: 'contain',
                borderRadius: '6px'
              }}
            />
          </div>

          {/* Two-Column Specifications & Quotation Grid */}
          <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', marginBottom: '20px' }}>
            
            {/* Left Column: Wall Tile Specifications & Consultation Details */}
            <div style={{
              flex: '1',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              boxSizing: 'border-box'
            }}>
              {/* Wall Tile Specifications */}
              <div 
                className="print-avoid-break"
                style={{
                  border: '1px solid rgba(197, 160, 89, 0.15)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  background: '#FAF8F5'
                }}
              >
                <h3 style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#C5A059',
                  margin: '0 0 6px 0',
                  borderBottom: '1px solid rgba(197, 160, 89, 0.2)',
                  paddingBottom: '3px'
                }}>Wall Tile Specifications</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px' }}>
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
                      ['Layout', wallTileConfig.layout.toUpperCase()],
                      ['Area Covered', '12.51 sq. m (134.6 sq. ft)'],
                      ['Quantity Required', `${quote.wallTileQty} pcs (10% buffer incl.)`]
                    ].map(([label, val]) => (
                      <tr key={label} style={{ borderBottom: '1px solid rgba(0,0,0,0.03)' }}>
                        <td style={{ padding: '3px 0', fontWeight: 500, color: '#7E7368' }}>{label}</td>
                        <td style={{ padding: '3px 0', fontWeight: 600, color: '#2C2520', textAlign: 'right' }}>{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Consultation Details Card */}
              <div style={{
                border: '1px solid rgba(197, 160, 89, 0.15)',
                borderRadius: '8px',
                padding: '10px 12px',
                background: '#FAF8F5'
              }}>
                <h3 style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#C5A059',
                  margin: '0 0 6px 0',
                  borderBottom: '1px solid rgba(197, 160, 89, 0.2)',
                  paddingBottom: '3px'
                }}>Design Consultation Details</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px' }}>
                  <tbody>
                    {[
                      ['Consultation ID', `ANUJ-${Math.floor(100000 + Math.random() * 900000)}`],
                      ['Visualizer Studio', 'Anuj Tiles Axiom 3D Engine'],
                      ['Store / Partner', 'Anuj Tiles Boutique Showroom'],
                      ['Status', 'Approved Design Spec']
                    ].map(([label, val]) => (
                      <tr key={label} style={{ borderBottom: '1px solid rgba(0,0,0,0.03)' }}>
                        <td style={{ padding: '3px 0', fontWeight: 500, color: '#7E7368' }}>{label}</td>
                        <td style={{ padding: '3px 0', fontWeight: 600, color: '#2C2520', textAlign: 'right' }}>{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Column: Floor Tile Specifications & Quotation Invoice */}
            <div style={{
              flex: '1',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              boxSizing: 'border-box'
            }}>
              {/* Floor Tile Specifications */}
              <div 
                className="print-avoid-break"
                style={{
                  border: '1px solid rgba(197, 160, 89, 0.15)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  background: '#FAF8F5'
                }}
              >
                <h3 style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#C5A059',
                  margin: '0 0 6px 0',
                  borderBottom: '1px solid rgba(197, 160, 89, 0.2)',
                  paddingBottom: '3px'
                }}>Floor Tile Specifications</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px' }}>
                  <tbody>
                    {[
                      ['Material', floorTileConfig.textureSet.toUpperCase()],
                      ['Tile Size', `${floorTileConfig.tileWidth * 1000}×${floorTileConfig.tileHeight * 1000} mm`],
                      ['Grout Width', `${floorTileConfig.groutWidth * 1000} mm`],
                      ['Grout Color', getGroutColorName(floorTileConfig.groutColor)],
                      ['Layout', floorTileConfig.layout.toUpperCase()],
                      ['Area Covered', '10.50 sq. m (113.0 sq. ft)'],
                      ['Quantity Required', `${quote.floorTileQty} pcs (10% buffer incl.)`]
                    ].map(([label, val]) => (
                      <tr key={label} style={{ borderBottom: '1px solid rgba(0,0,0,0.03)' }}>
                        <td style={{ padding: '3px 0', fontWeight: 500, color: '#7E7368' }}>{label}</td>
                        <td style={{ padding: '3px 0', fontWeight: 600, color: '#2C2520', textAlign: 'right' }}>{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Estimated Quotation Invoice */}
              <div 
                className="print-avoid-break"
                style={{
                  border: '1px solid rgba(197, 160, 89, 0.25)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  background: '#FAF8F5'
                }}
              >
                <h3 style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#C5A059',
                  margin: '0 0 6px 0',
                  borderBottom: '1px solid rgba(197, 160, 89, 0.25)',
                  paddingBottom: '3px'
                }}>Anuj Tiles Quotation Invoice</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px' }}>
                  <tbody>
                    {[
                      ['Wall Tiles Estimate', `₹${Math.round(quote.wallTileCost).toLocaleString('en-IN')}`],
                      ['Floor Tiles Estimate', `₹${Math.round(quote.floorTileCost).toLocaleString('en-IN')}`],
                      ['Grout Binder Estimate', `₹${Math.round(quote.groutCost).toLocaleString('en-IN')}`],
                      ['Subtotal', `₹${Math.round(quote.subtotal).toLocaleString('en-IN')}`],
                      ['GST (18%)', `₹${Math.round(quote.gstAmount).toLocaleString('en-IN')}`],
                      ['Estimated Net Quotation', `₹${Math.round(quote.netTotal).toLocaleString('en-IN')}`]
                    ].map(([label, val], idx, arr) => (
                      <tr key={label} style={{ 
                        borderBottom: idx === arr.length - 1 ? 'none' : '1px solid rgba(0,0,0,0.03)',
                        fontWeight: idx === arr.length - 1 ? 700 : 'normal',
                        color: idx === arr.length - 1 ? '#C5A059' : '#2C2520'
                      }}>
                        <td style={{ padding: '3px 0', color: idx === arr.length - 1 ? '#C5A059' : '#7E7368' }}>{label}</td>
                        <td style={{ padding: '3px 0', textAlign: 'right' }}>{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Signature / Approval Blocks */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '15px',
            marginBottom: '20px',
            padding: '0 8px'
          }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '8px', color: '#A69B8E', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Prepared By</div>
              <div style={{ height: '24px', borderBottom: '1px solid rgba(0,0,0,0.15)', width: '150px', margin: '4px 0' }} />
              <div style={{ fontSize: '9px', fontWeight: 600, color: '#2C2520' }}>Anuj Tiles Consultant Signature</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '8px', color: '#A69B8E', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Customer Approval</div>
              <div style={{ height: '24px', borderBottom: '1px solid rgba(0,0,0,0.15)', width: '150px', margin: '4px 0' }} />
              <div style={{ fontSize: '9px', fontWeight: 600, color: '#2C2520' }}>Authorized Signature / Date</div>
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

      <Canvas
        id="webgl-canvas"
        shadows
        frameloop="demand"
        dpr={(isMobile || isTablet) ? Math.min(window.devicePixelRatio, 1.5) : [1, 2]}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0
        }}
        camera={{ fov: 40, near: 0.1, far: 100, position: [7.88, 3.31, -6.80] }}
      >
        <color attach="background" args={[isNightMode ? '#101011' : '#FAF8F5']} />

        <ambientLight 
          intensity={isNightMode ? 0.22 : 0.5} 
          color={isNightMode ? '#FAF5EF' : '#FFFFFF'} 
        />
        
        <directionalLight
          position={isNightMode ? [5, 5, 2] : [4, 6, 4]}
          intensity={isNightMode ? 0.55 : 1.0}
          color={isNightMode ? '#FFF9F0' : '#FFFFFF'}
          castShadow
          shadow-mapSize={(isMobile || isTablet) ? [512, 512] : [1024, 1024]}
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
          isMobile={isMobile}
          isTablet={isTablet}
          onHotspotClick={handleHotspotClick}
        />

        {!(isMobile || isTablet) && (
          <EffectComposer multisampling={8}>
            <Bloom
              luminanceThreshold={0.8}
              luminanceSmoothing={0.9}
              intensity={isNightMode ? 1.5 : 0}
              mipmapBlur
            />
            <ToneMapping />
          </EffectComposer>
        )}

        <ResponsiveCamera />
        <CinematicIntro 
          startCinematic={startCinematic} 
          controlsRef={controlsRef} 
          cameraTweenRef={cameraTweenRef} 
        />


        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={12}
          minPolarAngle={Math.PI * 0.1}
          maxPolarAngle={Math.PI * 0.55}
        />
      </Canvas>
    </div>
  );
}
