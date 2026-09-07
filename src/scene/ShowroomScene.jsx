import React, { useLayoutEffect, useEffect, useState, useRef, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF, useTexture, Html } from '@react-three/drei';
import * as THREE from 'three';


// ── Live CAD Guideline Dimension Overlay Component ──
function CADGuidelines({ wallTileConfig, floorTileConfig }) {
  // Format active tile sizes dynamically to display on the guidelines
  const wallTileStr = `${Math.round(wallTileConfig.tileWidth * 1000)}×${Math.round(wallTileConfig.tileHeight * 1000)} mm`;
  const floorTileStr = `${Math.round(floorTileConfig.tileWidth * 1000)}×${Math.round(floorTileConfig.tileHeight * 1000)} mm`;

  const guidelines = useMemo(() => {
    return [
      // ── Floor Bounding Dimensions ──
      {
        start: [-1.5, 0.10, 1.8],
        end: [1.5, 0.10, 1.8],
        dir: 'x',
        crossDir: 'z',
        label: '3.00 m (Floor Width)',
        subLabel: `Tiles: ${floorTileStr}`,
        color: '#C5A059'
      },
      {
        start: [1.55, 0.10, -1.75],
        end: [1.55, 0.10, 1.75],
        dir: 'z',
        crossDir: 'x',
        label: '3.50 m (Floor Depth)',
        subLabel: `Tiles: ${floorTileStr}`,
        color: '#C5A059'
      },
      // ── Left Wall Dimensions ──
      {
        start: [-1.47, 0.12, -0.25],
        end: [-1.47, 0.12, 1.75],
        dir: 'z',
        crossDir: 'x',
        label: '2.00 m (Left Wall)',
        subLabel: `Tiles: ${wallTileStr}`,
        color: '#C5A059'
      },
      {
        start: [-1.47, 0.09, 1.76],
        end: [-1.47, 2.875, 1.76],
        dir: 'y',
        crossDir: 'x',
        label: '2.78 m (Wall Height)',
        color: '#C5A059'
      },
      // ── Back Left Wall Dimensions ──
      {
        start: [-1.485, 0.12, -0.22],
        end: [-0.485, 0.12, -0.22],
        dir: 'x',
        crossDir: 'z',
        label: '1.00 m (Back-Left Wall)',
        subLabel: `Tiles: ${wallTileStr}`,
        color: '#C5A059'
      },
      // ── Back Right Wall Dimensions ──
      {
        start: [-0.47, 0.12, -1.75],
        end: [-0.47, 0.12, -0.25],
        dir: 'z',
        crossDir: 'x',
        label: '1.50 m (Back-Right Wall)',
        subLabel: `Tiles: ${wallTileStr}`,
        color: '#C5A059'
      }
    ];
  }, [wallTileStr, floorTileStr]);

  // Memoize all geometry objects to prevent GPU allocation leaks on re-render
  const geometryData = useMemo(() => {
    return guidelines.map((g) => {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...g.start),
        new THREE.Vector3(...g.end)
      ]);

      const mid = [
        (g.start[0] + g.end[0]) / 2,
        (g.start[1] + g.end[1]) / 2,
        (g.start[2] + g.end[2]) / 2
      ];

      const createTickGeo = (point) => {
        const s = [...point];
        const e = [...point];
        const offset = 0.12;
        if (g.crossDir === 'x') { s[0] -= offset; e[0] += offset; }
        else if (g.crossDir === 'z') { s[2] -= offset; e[2] += offset; }
        else { s[0] -= offset; e[0] += offset; }
        return new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...s),
          new THREE.Vector3(...e)
        ]);
      };

      return {
        lineGeo,
        startTickGeo: createTickGeo(g.start),
        endTickGeo: createTickGeo(g.end),
        mid,
        color: g.color,
        label: g.label,
        subLabel: g.subLabel,
      };
    });
  }, [guidelines]);

  // Dispose old geometries when memoized data changes
  useEffect(() => {
    return () => {
      geometryData.forEach((d) => {
        d.lineGeo.dispose();
        d.startTickGeo.dispose();
        d.endTickGeo.dispose();
      });
    };
  }, [geometryData]);

  return (
    <group>
      {geometryData.map((d, idx) => (
        <group key={idx}>
          {/* Main dashed guide line */}
          <line geometry={d.lineGeo}>
            <lineBasicMaterial color={d.color} depthTest={false} depthWrite={false} />
          </line>

          {/* Perpendicular ticks at ends */}
          <line geometry={d.startTickGeo}>
            <lineBasicMaterial color={d.color} depthTest={false} depthWrite={false} />
          </line>
          <line geometry={d.endTickGeo}>
            <lineBasicMaterial color={d.color} depthTest={false} depthWrite={false} />
          </line>

          {/* Floating Glassmorphic Spec Tag */}
          <Html position={d.mid} center distanceFactor={5.5}>
            <div style={{
              fontFamily: '"Outfit", sans-serif',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: 'rgba(24, 21, 18, 0.90)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(197, 160, 89, 0.38)',
              borderRadius: '6px',
              padding: '4px 8px',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.4)',
              pointerEvents: 'none',
              userSelect: 'none',
              textAlign: 'center',
              whiteSpace: 'nowrap'
            }}>
              <span style={{
                fontSize: '9px',
                fontWeight: 700,
                color: '#C5A059',
                letterSpacing: '0.05em',
                textTransform: 'uppercase'
              }}>
                {d.label}
              </span>
              {d.subLabel && (
                <span style={{
                  fontSize: '7px',
                  fontWeight: 500,
                  color: 'rgba(255, 255, 255, 0.55)',
                  marginTop: '2px',
                  letterSpacing: '0.02em'
                }}>
                  {d.subLabel}
                </span>
              )}
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

// ── Interactive Viewport Hotspot Anchor Component ──
function Hotspot({ position, label, onClick }) {
  return (
    <Html position={position} center distanceFactor={5.5}>
      <div className="hotspot-container" onClick={onClick}>
        <div className="hotspot-ring" />
        <div className="hotspot-center" />
        <div className="hotspot-card">{label}</div>
      </div>
    </Html>
  );
}

export default function ShowroomScene({ isNightMode, wallTileConfig, floorTileConfig, showDimensions, isMobile, isTablet, onHotspotClick }) {
  // ── 0. Access R3F invalidate for demand-mode frame scheduling ──
  const { invalidate } = useThree();

  // ── 1. Load the Bathroom GLB Mesh ──
  const { scene } = useGLTF('/bathroom.glb');

  // ── 2. Load the WebP Optimized PBR Texture Maps ──
  const [
    wallDiff, wallNor, wallRough,
    potDiff, potNor,
    porcDiff, porcNor, porcRough,
    leafDiff, leafNor, leafRough
  ] = useTexture([
    '/textures/wall_plaster_diff.webp',
    '/textures/wall_plaster_nor.webp',
    '/textures/wall_plaster_rough.webp',
    '/textures/pot_travertine_diff.webp',
    '/textures/pot_travertine_nor.webp',
    '/textures/porcelain_diff.webp',
    '/textures/porcelain_nor.webp',
    '/textures/porcelain_rough.webp',
    '/textures/leaf_diff.webp',
    '/textures/leaf_nor.webp',
    '/textures/leaf_rough.webp'
  ]);

  // ── 2b. Load essential tile texture sets upfront (White and Brown) ──
  const [
    tWhiteDiff, tWhiteNor, tWhiteRough,
    tBrownDiff, tBrownNor, tBrownRough
  ] = useTexture([
    '/textures/tile_white_diff.webp',
    '/textures/tile_white_nor.webp',
    '/textures/tile_white_rough.webp',
    '/textures/tile_brown_diff.webp',
    '/textures/tile_brown_nor.webp',
    '/textures/tile_brown_rough.webp'
  ]);

  // State to hold lazy preloaded mosaic textures
  const [mosaicTextures, setMosaicTextures] = useState(null);

  // ── Preload Mosaic textures asynchronously in background after mount ──
  useEffect(() => {
    const timer = setTimeout(() => {
      const loader = new THREE.TextureLoader();
      Promise.all([
        new Promise(res => loader.load('/textures/tile_mosaic_diff.webp', res)),
        new Promise(res => loader.load('/textures/tile_mosaic_nor.webp', res)),
        new Promise(res => loader.load('/textures/tile_mosaic_rough.webp', res))
      ]).then(([diff, nor, rough]) => {
        diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
        diff.colorSpace = THREE.SRGBColorSpace;
        nor.wrapS = nor.wrapT = THREE.RepeatWrapping;
        rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
        setMosaicTextures({ diff, nor, rough });
        console.log("✓ Mosaic textures preloaded asynchronously in background.");
      });
    }, 1200); // 1.2s delay to give full CPU/network priority to entrance animation & initial load

    return () => clearTimeout(timer);
  }, []);

  // Refs to hold compiled shader uniforms for wall sides and floor tiles reactively
  const wallLeftUniformsRef = useRef(null);
  const wallBackLeftUniformsRef = useRef(null);
  const wallBackRightUniformsRef = useRef(null);
  const floorUniformsRef = useRef(null);

  // Memoize texture sets for quick lookup, falling back to white tiles if mosaic hasn't loaded yet
  const textureSets = useMemo(() => ({
    white:  { diff: tWhiteDiff,  nor: tWhiteNor,  rough: tWhiteRough },
    brown:  { diff: tBrownDiff,  nor: tBrownNor,  rough: tBrownRough },
    mosaic: mosaicTextures || { diff: tWhiteDiff, nor: tWhiteNor, rough: tWhiteRough },
  }), [tWhiteDiff, tWhiteNor, tWhiteRough, tBrownDiff, tBrownNor, tBrownRough, mosaicTextures]);

  // ── 3. Configure Texture Wrapping & Scales ──
  useLayoutEffect(() => {
    // Plaster Wall repeat configuration
    [wallDiff, wallNor, wallRough].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      tex.colorSpace = THREE.SRGBColorSpace;
    });

    // Porcelain repeats
    [porcDiff, porcNor, porcRough].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
    });

    // Travertine Pot repeat configuration
    [potDiff, potNor].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1.5, 1.5);
    });

    // Leaves set to clamp
    [leafDiff, leafNor, leafRough].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    });

    // Configure essential tile textures for repeating
    [tWhiteDiff, tWhiteNor, tWhiteRough, tBrownDiff, tBrownNor, tBrownRough].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      if (tex === tWhiteDiff || tex === tBrownDiff) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
    });
  }, [wallDiff, wallNor, wallRough, porcDiff, porcNor, porcRough, potDiff, potNor, leafDiff, leafNor, leafRough, tWhiteDiff, tWhiteNor, tWhiteRough, tBrownDiff, tBrownNor, tBrownRough]);

  // ── 3b. Reactively update tile shader uniforms when configs change ──
  useLayoutEffect(() => {
    [wallLeftUniformsRef, wallBackLeftUniformsRef, wallBackRightUniformsRef].forEach((ref) => {
      if (!ref.current) return;
      const u = ref.current;
      u.uTileSize.value.set(wallTileConfig.tileWidth, wallTileConfig.tileHeight);
      u.uGroutWidth.value = wallTileConfig.groutWidth;
      u.uGroutColor.value.set(wallTileConfig.groutColor[0], wallTileConfig.groutColor[1], wallTileConfig.groutColor[2]);
      u.uTileOffset.value = wallTileConfig.layout === 'brick' ? 0.5 : 0.0;
    });
    invalidate();
  }, [wallTileConfig.tileWidth, wallTileConfig.tileHeight, wallTileConfig.groutWidth, wallTileConfig.groutColor, wallTileConfig.layout, invalidate]);

  useLayoutEffect(() => {
    if (!floorUniformsRef.current) return;
    const u = floorUniformsRef.current;
    u.uTileSize.value.set(floorTileConfig.tileWidth, floorTileConfig.tileHeight);
    u.uGroutWidth.value = floorTileConfig.groutWidth;
    u.uGroutColor.value.set(floorTileConfig.groutColor[0], floorTileConfig.groutColor[1], floorTileConfig.groutColor[2]);
    u.uTileOffset.value = floorTileConfig.layout === 'brick' ? 0.5 : 0.0;
    invalidate();
  }, [floorTileConfig.tileWidth, floorTileConfig.tileHeight, floorTileConfig.groutWidth, floorTileConfig.groutColor, floorTileConfig.layout, invalidate]);

  // ── 3c. Keep mutable refs to configuration states to avoid stale closures in Three.js callbacks ──
  const wallTileConfigRef = useRef(wallTileConfig);
  const floorTileConfigRef = useRef(floorTileConfig);
  useLayoutEffect(() => {
    wallTileConfigRef.current = wallTileConfig;
    floorTileConfigRef.current = floorTileConfig;
  }, [wallTileConfig, floorTileConfig]);

  // ── 4. Memoize all materials EXACTLY ONCE to prevent shader recompilations ──
  const materials = useMemo(() => {
    // Plaster Wall Material
    const plasterMaterial = new THREE.MeshPhysicalMaterial({
      map: wallDiff,
      normalMap: wallNor,
      roughnessMap: wallRough,
      roughness: 0.9,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.5, 0.5),
      envMapIntensity: 0.2
    });

    // Travertine Vase/Pot Material
    const travertineMaterial = new THREE.MeshPhysicalMaterial({
      map: potDiff,
      normalMap: potNor,
      roughness: 0.85,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.8, 0.8),
      envMapIntensity: 0.3
    });

    // Matte dark soil material for the plant pot interior to prevent coplanar Z-fighting
    const soilMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#3A322C'), // Saturated dark soil/earth brown
      roughness: 0.95,
      metalness: 0.0,
      clearcoat: 0.0,
      envMapIntensity: 0.1
    });

    const porcelainMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: 0.18,
      metalness: 0.0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.35,
    });

    porcelainMaterial.customProgramCacheKey = () => 'procedural_marble';

    porcelainMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vLocalPosition;
        `
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vLocalPosition = transformed;
        `
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vLocalPosition;

        float hash(vec3 p) {
          vec3 s = vec3(127.1, 311.7, 74.7);
          return fract(sin(dot(p, s)) * 43758.5453123);
        }

        float noise3D(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          vec3 u = f * f * (3.0 - 2.0 * f);

          return mix(
            mix(mix(hash(i + vec3(0.0, 0.0, 0.0)), hash(i + vec3(1.0, 0.0, 0.0)), u.x),
                mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), u.x), u.y),
            mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), u.x),
                mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), u.x), u.y), u.z
          );
        }

        float marbleNoise(vec3 p) {
          float value = 0.0;
          value += 0.500 * noise3D(p);
          p *= 2.0;
          value += 0.250 * noise3D(p);
          p *= 2.0;
          value += 0.125 * noise3D(p);
          return value;
        }
        `
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        
        vec3 marblePos = vLocalPosition * 4.5;
        float n = marbleNoise(marblePos);
        float veinVal = sin(marblePos.y * 1.5 + marblePos.x * 0.8 + n * 4.0);
        veinVal = abs(veinVal);
        veinVal = smoothstep(0.08, 0.45, veinVal);
        
        vec3 marbleBase = vec3(0.98, 0.98, 0.97);
        vec3 marbleVeinSoft = vec3(0.85, 0.85, 0.84);
        vec3 marbleVeinSharp = vec3(0.40, 0.40, 0.39);
        
        vec3 finalMarbleColor = mix(marbleVeinSoft, marbleBase, veinVal);
        
        float fineCrack = abs(noise3D(marblePos * 4.0 + vec3(3.3)));
        fineCrack = 1.0 - smoothstep(0.015, 0.045, fineCrack);
        finalMarbleColor = mix(finalMarbleColor, marbleVeinSharp, fineCrack * 0.35);
        
        diffuseColor.rgb = finalMarbleColor;
        `
      );
    };

    // Champagne Anodized Brushed Gold Material (Clearcoat lowered for soft satin finish)
    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C5A059'),
      metalness: 1.0,
      roughness: 0.32,
      clearcoat: 0.1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.45
    });

    // Premium Architectural Crystal Glass (Ultra-clear, razor-sharp, zero-blur)
    const luxuryGlassMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'), // Pure neutral crystal clarity - no color tinting
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      transmission: 0.98,                // High transmission for razor-sharp view
      thickness: 0.005,                  // True architectural glass thickness (5mm instead of 80mm)
      ior: 1.08,                         // Subtle, natural refraction index without distortion
      roughness: 0.0,                    // Zero roughness eliminates transmission mipmap blur completely
      metalness: 0.0,
      clearcoat: 1.0,                    // High-end polished surface reflection
      clearcoatRoughness: 0.0,           // Pin-sharp specular glints
      envMapIntensity: 0.65
    });

    // Perfect Mirror Material (Balanced reflection)
    const mirrorMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      metalness: 1.0,
      roughness: 0.0,
      envMapIntensity: 0.9
    });

    // Foliage Leaf Material
    const leafMaterial = new THREE.MeshPhysicalMaterial({
      map: leafDiff,
      normalMap: leafNor,
      roughnessMap: leafRough,
      roughness: 0.35,
      metalness: 0.0,
      transmission: 0.35,
      thickness: 0.08,
      side: THREE.DoubleSide,
      envMapIntensity: 0.25
    });

    // Warm Emissive LED Architectural Strip Material
    const luminousStripMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#EAE6DF'),
      roughness: 0.2,
      metalness: 0.0,
      emissive: new THREE.Color('#FFB877'),
      emissiveIntensity: 0.0,
      toneMapped: false
    });

    // Vanity Base Material
    const woodMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#E3DCCF'),
      roughness: 0.65,
      metalness: 0.0
    });

    // Helper to build shader-injected tile materials
    const createTileMaterial = (namePrefix) => {
      const activeSet = textureSets.white;

      const mat = new THREE.MeshPhysicalMaterial({
        map: activeSet.diff,
        normalMap: activeSet.nor,
        roughnessMap: activeSet.rough,
        roughness: 0.08,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        normalScale: new THREE.Vector2(0.6, 0.6),
        envMapIntensity: 0.5
      });

      const tileUniforms = {
        uTileSize:   { value: new THREE.Vector2(0.6, 1.2) },
        uGroutWidth: { value: 0.003 },
        uGroutColor: { value: new THREE.Vector3(0.29, 0.29, 0.29) },
        uTileOffset: { value: 0.0 },
        uMappingMode: { value: 2.0 } // Default to local + random offset
      };

      // Exclude textureKey from cache key to completely prevent shader compiles during texture swaps
      mat.customProgramCacheKey = () => `tile_grid_${namePrefix}`;

      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, tileUniforms);

        if (namePrefix === 'wall_left') {
          wallLeftUniformsRef.current = shader.uniforms;
          const conf = wallTileConfigRef.current;
          shader.uniforms.uTileSize.value.set(conf.tileWidth, conf.tileHeight);
          shader.uniforms.uGroutWidth.value = conf.groutWidth;
          shader.uniforms.uGroutColor.value.set(conf.groutColor[0], conf.groutColor[1], conf.groutColor[2]);
          shader.uniforms.uTileOffset.value = conf.layout === 'brick' ? 0.5 : 0.0;
          shader.uniforms.uMappingMode.value = (conf.textureLeft === 'mosaic') ? 1.0 : 2.0;
        } else if (namePrefix === 'wall_backleft') {
          wallBackLeftUniformsRef.current = shader.uniforms;
          const conf = wallTileConfigRef.current;
          shader.uniforms.uTileSize.value.set(conf.tileWidth, conf.tileHeight);
          shader.uniforms.uGroutWidth.value = conf.groutWidth;
          shader.uniforms.uGroutColor.value.set(conf.groutColor[0], conf.groutColor[1], conf.groutColor[2]);
          shader.uniforms.uTileOffset.value = conf.layout === 'brick' ? 0.5 : 0.0;
          shader.uniforms.uMappingMode.value = (conf.textureBackLeft === 'mosaic') ? 1.0 : 2.0;
        } else if (namePrefix === 'wall_backright') {
          wallBackRightUniformsRef.current = shader.uniforms;
          const conf = wallTileConfigRef.current;
          shader.uniforms.uTileSize.value.set(conf.tileWidth, conf.tileHeight);
          shader.uniforms.uGroutWidth.value = conf.groutWidth;
          shader.uniforms.uGroutColor.value.set(conf.groutColor[0], conf.groutColor[1], conf.groutColor[2]);
          shader.uniforms.uTileOffset.value = conf.layout === 'brick' ? 0.5 : 0.0;
          shader.uniforms.uMappingMode.value = (conf.textureBackRight === 'mosaic') ? 1.0 : 2.0;
        } else if (namePrefix === 'floor') {
          floorUniformsRef.current = shader.uniforms;
          const conf = floorTileConfigRef.current;
          shader.uniforms.uTileSize.value.set(conf.tileWidth, conf.tileHeight);
          shader.uniforms.uGroutWidth.value = conf.groutWidth;
          shader.uniforms.uGroutColor.value.set(conf.groutColor[0], conf.groutColor[1], conf.groutColor[2]);
          shader.uniforms.uTileOffset.value = conf.layout === 'brick' ? 0.5 : 0.0;
          shader.uniforms.uMappingMode.value = (conf.textureSet === 'mosaic') ? 1.0 : 2.0;
        }

        shader.vertexShader = shader.vertexShader.replace(
          '#include <common>',
          `
          #include <common>
          varying vec3 vWorldPosition;
          varying vec3 vWorldNormal_custom;
          `
        );
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          vec4 worldPos4 = modelMatrix * vec4(transformed, 1.0);
          vWorldPosition = worldPos4.xyz;
          vWorldNormal_custom = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
          `
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',
          `
          #include <common>
          varying vec3 vWorldPosition;
          varying vec3 vWorldNormal_custom;
          uniform vec2 uTileSize;
          uniform float uGroutWidth;
          uniform vec3 uGroutColor;
          uniform float uTileOffset;
          uniform float uMappingMode; // 0.0: Continuous, 1.0: Aligned, 2.0: Randomized

          float groutMask = 0.0;
          vec2 customUV = vec2(0.0);
          vec2 tileCoord = vec2(0.0);
          vec2 tileFract = vec2(0.0);
          vec2 bevelSlope = vec2(0.0);
          `
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          'void main() {',
          `
          void main() {
            vec3 absN = abs(vWorldNormal_custom);
            vec2 tileUV;
            if (absN.y > absN.x && absN.y > absN.z) {
              tileUV = vWorldPosition.xz;
            } else if (absN.x > absN.z) {
              tileUV = vWorldPosition.zy;
            } else {
              tileUV = vWorldPosition.xy;
            }

            tileCoord = tileUV / uTileSize;

            if (uTileOffset > 0.01) {
              float row = floor(tileCoord.y);
              tileCoord.x += uTileOffset * mod(row, 2.0);
            }

            vec2 tileIndex = floor(tileCoord);
            tileFract = fract(tileCoord);

            // Pseudo-random offset based on tile grid index
            float h1 = fract(sin(dot(tileIndex, vec2(127.1, 311.7))) * 43758.5453123);
            float h2 = fract(cos(dot(tileIndex, vec2(93.912, 45.129))) * 23412.9512313);
            vec2 randOffset = vec2(h1, h2);

            #ifdef USE_MAP
              customUV = (uMappingMode > 0.5) ? ((uMappingMode > 1.5) ? (tileFract + randOffset) : tileFract) : vMapUv;
            #else
              customUV = (uMappingMode > 1.5) ? (tileFract + randOffset) : tileFract;
            #endif

            // --- Grout and Bevel calculations ---
            vec2 fw = fwidth(tileCoord);
            vec2 minGroutHalf = fw * 0.375;
            vec2 groutHalf = max((uGroutWidth * 0.5) / uTileSize, minGroutHalf);

            float gx = 1.0 - smoothstep(groutHalf.x - fw.x * 0.5, groutHalf.x + fw.x * 0.5, tileFract.x)
                           + smoothstep(1.0 - groutHalf.x - fw.x * 0.5, 1.0 - groutHalf.x + fw.x * 0.5, tileFract.x);
            float gy = 1.0 - smoothstep(groutHalf.y - fw.y * 0.5, groutHalf.y + fw.y * 0.5, tileFract.y)
                           + smoothstep(1.0 - groutHalf.y - fw.y * 0.5, 1.0 - groutHalf.y + fw.y * 0.5, tileFract.y);
            
            float rawGroutHalfX = (uGroutWidth * 0.5) / uTileSize.x;
            float rawGroutHalfY = (uGroutWidth * 0.5) / uTileSize.y;
            
            if (rawGroutHalfX < minGroutHalf.x) {
              gx *= (rawGroutHalfX / minGroutHalf.x);
            }
            if (rawGroutHalfY < minGroutHalf.y) {
              gy *= (rawGroutHalfY / minGroutHalf.y);
            }

            groutMask = clamp(gx + gy, 0.0, 1.0);

            // Physical bevel width in meters (5mm bevel)
            float bevelPhys = 0.005;
            vec2 bevelUV = bevelPhys / uTileSize;

            // Slope intensity factor (strength of the bevel reflection catch)
            float slopeStrength = 0.28;

            // Branch-free, mathematically continuous, and antialiased bevel calculations
            float leftSlope = 1.0 - smoothstep(groutHalf.x, groutHalf.x + bevelUV.x, tileFract.x);
            float rightSlope = smoothstep(1.0 - groutHalf.x - bevelUV.x, 1.0 - groutHalf.x, tileFract.x);
            float bottomSlope = 1.0 - smoothstep(groutHalf.y, groutHalf.y + bevelUV.y, tileFract.y);
            float topSlope = smoothstep(1.0 - groutHalf.y - bevelUV.y, 1.0 - groutHalf.y, tileFract.y);

            bevelSlope.x = (-leftSlope + rightSlope) * slopeStrength * (1.0 - groutMask);
            bevelSlope.y = (-bottomSlope + topSlope) * slopeStrength * (1.0 - groutMask);
          `
        );

        // Replace map_fragment to sample diffuse using our custom tile UVs
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
          #ifdef USE_MAP
            vec4 sampledDiffuseColor = texture2D( map, customUV );
            #ifdef DECODE_VIDEO_TEXTURE
              sampledDiffuseColor = vec4( mix( pow( sampledDiffuseColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), sampledDiffuseColor.rgb * 0.0773993808, vec3( lessThanEqual( sampledDiffuseColor.rgb, vec3( 0.04045 ) ) ) ), sampledDiffuseColor.w );
            #endif
            diffuseColor *= sampledDiffuseColor;
          #endif
          `
        );

        // Replace normal_fragment_maps to sample normal map using custom tile UVs + add bevel perturbation
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
          #ifdef USE_NORMALMAP_TANGENTSPACE
            vec3 mapN = texture2D( normalMap, customUV ).xyz * 2.0 - 1.0;
            mapN.xy *= normalScale;
            mapN.xy += bevelSlope;
            normal = normalize( tbn * mapN );
          #elif defined( USE_BUMPMAP )
            normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
          #else
            normal = normalize( tbn * vec3(bevelSlope, 1.0) );
          #endif
          `
        );

        // Replace roughnessmap_fragment to sample roughness using custom tile UVs
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `
          float roughnessFactor = roughness;
          #ifdef USE_ROUGHNESSMAP
            vec4 texelRoughness = texture2D( roughnessMap, customUV );
            roughnessFactor *= texelRoughness.g;
          #endif
          `
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, uGroutColor, groutMask);
          `
        );
      };

      return mat;
    };

    const leftWallTileMaterial = createTileMaterial('wall_left');
    const backLeftWallTileMaterial = createTileMaterial('wall_backleft');
    const backRightWallTileMaterial = createTileMaterial('wall_backright');
    const floorTileMaterial = createTileMaterial('floor');

    return {
      plasterMaterial,
      travertineMaterial,
      soilMaterial,
      porcelainMaterial,
      goldMaterial,
      luxuryGlassMaterial,
      mirrorMaterial,
      leafMaterial,
      luminousStripMaterial,
      woodMaterial,
      leftWallTileMaterial,
      backLeftWallTileMaterial,
      backRightWallTileMaterial,
      floorTileMaterial
    };
  }, [
    wallDiff, wallNor, wallRough, 
    potDiff, potNor, 
    porcDiff, porcNor, porcRough, 
    leafDiff, leafNor, leafRough, 
    tWhiteDiff, tWhiteNor, tWhiteRough
  ]);

  const {
    plasterMaterial,
    travertineMaterial,
    soilMaterial,
    porcelainMaterial,
    goldMaterial,
    luxuryGlassMaterial,
    mirrorMaterial,
    leafMaterial,
    luminousStripMaterial,
    woodMaterial,
    leftWallTileMaterial,
    backLeftWallTileMaterial,
    backRightWallTileMaterial,
    floorTileMaterial
  } = materials;

  // WebGL GPU Resource Garbage Collection to reclaim GPU memory on unmount
  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => {
        if (mat && typeof mat.dispose === 'function') {
          mat.dispose();
        }
      });
      console.log("♻ WebGL materials successfully garbage collected.");
    };
  }, [materials]);

  useLayoutEffect(() => {
    scene.traverse((child) => {
      // Shifting the entire group upwards by 2mm (0.002m) completely eliminates coplanar Z-fighting with the floor tiles
      if (child.name === 'Plant') {
        child.position.y += 0.002;
      }

      if (!child.isMesh) return;

      child.castShadow = true;
      child.receiveShadow = true;

      const name       = (child.name        || '').toLowerCase();
      const parentName = (child.parent?.name || '').toLowerCase();
      const has = (term) => name.includes(term) || parentName.includes(term);

      // Floor vs Wall Tiles
      if (has('floor_tile')) {
        child.material = floorTileMaterial;
        return;
      }
      if (has('back_left_wall_tile')) {
        child.material = backLeftWallTileMaterial;
        return;
      }
      if (has('back_right_wall_tile')) {
        child.material = backRightWallTileMaterial;
        return;
      }
      if (has('left_wall_tile')) {
        child.material = leftWallTileMaterial;
        return;
      }
      if (has('tile') || has('wall_tile')) {
        child.material = leftWallTileMaterial;
        return;
      }

      // Metal Controls -> Gold
      if (has('button') || has('control') || has('plate') || has('flush_button')) {
        child.material = goldMaterial;
        return;
      }

      // Faucets, Showers, Valves, Glass Tracks, Riser Rails & Window Frames -> Gold
      if (
        has('tap')       || has('shower')    || has('hose')   ||
        has('faucet')    || has('rail')      || has('handle') ||
        has('frame')     || has('cylinder')  || has('circle') ||
        has('holder')    || has('nurbspath')
      ) {
        child.material = goldMaterial;
        return;
      }

      // Bathtub, Toilet Body & Seat, Wash Basin -> porcelain / porcelain
      if (
        name === 'body'   || name === 'washbasin' || name === 'seat' ||
        name === 'tub org' || name === 'tub_org'  ||
        has('toilet') || has('tub')   || has('wash') ||
        has('basin')  || has('sink')  || has('seat') || has('body')
      ) {
        child.material = porcelainMaterial;
        return;
      }

      // Glass Enclosures & Windows -> Glass
      if (has('glass') || has('panel')) {
        child.material = luxuryGlassMaterial;
        return;
      }

      // Mirrors
      if (has('mirror')) {
        child.material = mirrorMaterial;
        return;
      }

      // Plant Pot / Vase -> Travertine
      if (has('pot') || has('vase')) {
        child.material = travertineMaterial;
        return;
      }

      // Plant Interior Soil (Clay) -> Matte Earth
      if (has('clay')) {
        child.material = soilMaterial;
        return;
      }

      // Foliage (Plant Leaves)
      if (has('leaf') || has('plant') || has('monstera')) {
        child.material = leafMaterial;
        return;
      }

      // Luminous LED Backlight Strips
      if (has('luminous') || has('strip')) {
        child.material = luminousStripMaterial;
        return;
      }

      // Left Wall, Right Wall, Back Wall, Floor Base -> Plaster Wall Texture
      if (
        !has('tile') &&
        (has('left_wall') || has('right_wall') || has('back_wall') ||
         has('floor_base') || has('floorbase') || has('wall'))
      ) {
        child.material = plasterMaterial;
        return;
      }

      // Vanity Wood Details
      if (has('vanity') || has('cabinet') || has('wood')) {
        child.material = woodMaterial;
        return;
      }

      // Default fallback
      child.material = plasterMaterial;
    });
  }, [
    scene,
    leftWallTileMaterial,
    backLeftWallTileMaterial,
    backRightWallTileMaterial,
    floorTileMaterial,
    goldMaterial,
    porcelainMaterial,
    luxuryGlassMaterial,
    mirrorMaterial,
    travertineMaterial,
    leafMaterial,
    luminousStripMaterial,
    woodMaterial,
    plasterMaterial
  ]);

  // ── 4b. Swapping textures in-place on existing material instances (O(1) texture swapping) ──
  useLayoutEffect(() => {
    const leftSet = textureSets[wallTileConfig.textureLeft] || textureSets.white;
    leftWallTileMaterial.map = leftSet.diff;
    leftWallTileMaterial.normalMap = leftSet.nor;
    leftWallTileMaterial.roughnessMap = leftSet.rough;
    leftWallTileMaterial.needsUpdate = true;
    if (wallLeftUniformsRef.current) {
      wallLeftUniformsRef.current.uMappingMode.value = (wallTileConfig.textureLeft === 'mosaic') ? 1.0 : 2.0;
    }
    invalidate();
  }, [wallTileConfig.textureLeft, leftWallTileMaterial, textureSets, invalidate]);

  useLayoutEffect(() => {
    const backLeftSet = textureSets[wallTileConfig.textureBackLeft] || textureSets.white;
    backLeftWallTileMaterial.map = backLeftSet.diff;
    backLeftWallTileMaterial.normalMap = backLeftSet.nor;
    backLeftWallTileMaterial.roughnessMap = backLeftSet.rough;
    backLeftWallTileMaterial.needsUpdate = true;
    if (wallBackLeftUniformsRef.current) {
      wallBackLeftUniformsRef.current.uMappingMode.value = (wallTileConfig.textureBackLeft === 'mosaic') ? 1.0 : 2.0;
    }
    invalidate();
  }, [wallTileConfig.textureBackLeft, backLeftWallTileMaterial, textureSets, invalidate]);

  useLayoutEffect(() => {
    const backRightSet = textureSets[wallTileConfig.textureBackRight] || textureSets.white;
    backRightWallTileMaterial.map = backRightSet.diff;
    backRightWallTileMaterial.normalMap = backRightSet.nor;
    backRightWallTileMaterial.roughnessMap = backRightSet.rough;
    backRightWallTileMaterial.needsUpdate = true;
    if (wallBackRightUniformsRef.current) {
      wallBackRightUniformsRef.current.uMappingMode.value = (wallTileConfig.textureBackRight === 'mosaic') ? 1.0 : 2.0;
    }
    invalidate();
  }, [wallTileConfig.textureBackRight, backRightWallTileMaterial, textureSets, invalidate]);

  useLayoutEffect(() => {
    const floorSet = textureSets[floorTileConfig.textureSet] || textureSets.white;
    floorTileMaterial.map = floorSet.diff;
    floorTileMaterial.normalMap = floorSet.nor;
    floorTileMaterial.roughnessMap = floorSet.rough;
    floorTileMaterial.needsUpdate = true;
    if (floorUniformsRef.current) {
      floorUniformsRef.current.uMappingMode.value = (floorTileConfig.textureSet === 'mosaic') ? 1.0 : 2.0;
    }
    invalidate();
  }, [floorTileConfig.textureSet, floorTileMaterial, textureSets, invalidate]);

  // ── 4c. Reactive Day/Night parameters update in-place without rebuilding shaders ──
  useLayoutEffect(() => {
    const envScale = isNightMode ? 0.45 : 1.0;

    plasterMaterial.envMapIntensity = 0.2 * envScale;
    travertineMaterial.envMapIntensity = 0.3 * envScale;
    soilMaterial.envMapIntensity = 0.1 * envScale;          // Keep soil dark and matte
    porcelainMaterial.envMapIntensity = 0.35 * envScale;
    goldMaterial.envMapIntensity = 0.45 * envScale; // Softer champagne anodized sheen
    luxuryGlassMaterial.envMapIntensity = 0.7 * envScale;   // Quieter reflections
    mirrorMaterial.envMapIntensity = 0.9 * envScale;        // Refined mirror reflectivity
    leafMaterial.envMapIntensity = 0.25 * envScale;

    // Harmonious tile glazes that showcase marble veins without washing out
    leftWallTileMaterial.envMapIntensity = 0.5 * envScale;
    backLeftWallTileMaterial.envMapIntensity = 0.5 * envScale;
    backRightWallTileMaterial.envMapIntensity = 0.5 * envScale;
    floorTileMaterial.envMapIntensity = 0.55 * envScale;

    luminousStripMaterial.color.set(isNightMode ? '#FFD2A0' : '#EAE6DF');
    luminousStripMaterial.emissiveIntensity = isNightMode ? 3.2 : 0.0;
    luminousStripMaterial.needsUpdate = true;
    invalidate();
  }, [
    isNightMode, invalidate,
    plasterMaterial,
    travertineMaterial,
    soilMaterial,
    porcelainMaterial,
    goldMaterial,
    luxuryGlassMaterial,
    mirrorMaterial,
    leafMaterial,
    leftWallTileMaterial,
    backLeftWallTileMaterial,
    backRightWallTileMaterial,
    floorTileMaterial,
    luminousStripMaterial
  ]);

  const yOffset = isMobile ? 0.28 : (isTablet ? 0.14 : 0);

  return (
    <group position={[0, yOffset, 0]} rotation={[0, Math.PI / 2, 0]}>
      <primitive object={scene} />
      {showDimensions && (
        <CADGuidelines 
          wallTileConfig={wallTileConfig} 
          floorTileConfig={floorTileConfig} 
        />
      )}

      {/* ── Interactive Viewport Hotspot Anchors ── */}
      <Hotspot position={[-1.48, 1.5, 0.75]} label="Customize Wall" onClick={() => onHotspotClick?.('wall')} />
      <Hotspot position={[-0.46, 1.5, -1.0]} label="Customize Wall" onClick={() => onHotspotClick?.('wall')} />
      <Hotspot position={[0.3, 0.095, 0.3]} label="Customize Floor" onClick={() => onHotspotClick?.('floor')} />
      <Hotspot position={[-0.82, 1.35, -0.92]} label="Vanity View" onClick={() => onHotspotClick?.('vanity')} />
    </group>
  );
}

useGLTF.preload('/bathroom.glb');
