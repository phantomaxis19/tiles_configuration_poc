import React, { useLayoutEffect, useRef, useMemo } from 'react';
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

  return (
    <group>
      {guidelines.map((g, idx) => {
        // Create points for the main CAD dimension line
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...g.start),
          new THREE.Vector3(...g.end)
        ]);

        // Compute the line midpoint
        const mid = [
          (g.start[0] + g.end[0]) / 2,
          (g.start[1] + g.end[1]) / 2,
          (g.start[2] + g.end[2]) / 2
        ];

        // Create crossbar ticks (0.12m total length, 0.06m on each side of the point)
        const createTickGeo = (point) => {
          const s = [...point];
          const e = [...point];
          const offset = 0.06;
          
          if (g.crossDir === 'x') {
            s[0] -= offset;
            e[0] += offset;
          } else if (g.crossDir === 'z') {
            s[2] -= offset;
            e[2] += offset;
          } else {
            s[0] -= offset;
            e[0] += offset;
          }
          return new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(...s),
            new THREE.Vector3(...e)
          ]);
        };

        const startTickGeo = createTickGeo(g.start);
        const endTickGeo = createTickGeo(g.end);

        return (
          <group key={idx}>
            {/* Main dashed guide line */}
            <line geometry={lineGeo}>
              <lineBasicMaterial color={g.color} opacity={0.55} transparent depthWrite={false} />
            </line>

            {/* Perpendicular ticks at ends */}
            <line geometry={startTickGeo}>
              <lineBasicMaterial color={g.color} opacity={0.75} transparent depthWrite={false} />
            </line>
            <line geometry={endTickGeo}>
              <lineBasicMaterial color={g.color} opacity={0.75} transparent depthWrite={false} />
            </line>

            {/* Floating Glassmorphic Spec Tag */}
            <Html position={mid} center distanceFactor={5.5}>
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
                  {g.label}
                </span>
                {g.subLabel && (
                  <span style={{
                    fontSize: '7px',
                    fontWeight: 500,
                    color: 'rgba(255, 255, 255, 0.55)',
                    marginTop: '2px',
                    letterSpacing: '0.02em'
                  }}>
                    {g.subLabel}
                  </span>
                )}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export default function ShowroomScene({ isNightMode, wallTileConfig, floorTileConfig, showDimensions }) {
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

  // ── 2b. Load ALL tile texture sets upfront ──
  const [
    tWhiteDiff, tWhiteNor, tWhiteRough,
    tBrownDiff, tBrownNor, tBrownRough,
    tMosaicDiff, tMosaicNor, tMosaicRough
  ] = useTexture([
    '/textures/tile_white_diff.webp',
    '/textures/tile_white_nor.webp',
    '/textures/tile_white_rough.webp',
    '/textures/tile_brown_diff.webp',
    '/textures/tile_brown_nor.webp',
    '/textures/tile_brown_rough.webp',
    '/textures/tile_mosaic_diff.webp',
    '/textures/tile_mosaic_nor.webp',
    '/textures/tile_mosaic_rough.webp'
  ]);

  // Refs to hold compiled shader uniforms for wall sides and floor tiles reactively
  const wallLeftUniformsRef = useRef(null);
  const wallBackLeftUniformsRef = useRef(null);
  const wallBackRightUniformsRef = useRef(null);
  const floorUniformsRef = useRef(null);

  // Memoize texture sets for quick lookup
  const textureSets = useMemo(() => ({
    white:  { diff: tWhiteDiff,  nor: tWhiteNor,  rough: tWhiteRough },
    brown:  { diff: tBrownDiff,  nor: tBrownNor,  rough: tBrownRough },
    mosaic: { diff: tMosaicDiff, nor: tMosaicNor, rough: tMosaicRough },
  }), [tWhiteDiff, tWhiteNor, tWhiteRough, tBrownDiff, tBrownNor, tBrownRough, tMosaicDiff, tMosaicNor, tMosaicRough]);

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

    // Configure ALL tile textures for repeating
    Object.values(textureSets).forEach((set) => {
      [set.diff, set.nor, set.rough].forEach((tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      });
      set.diff.colorSpace = THREE.SRGBColorSpace;
    });
  }, [wallDiff, wallNor, wallRough, porcDiff, porcNor, porcRough, potDiff, potNor, leafDiff, leafNor, leafRough, textureSets]);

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
  }, [wallTileConfig.tileWidth, wallTileConfig.tileHeight, wallTileConfig.groutWidth, wallTileConfig.groutColor, wallTileConfig.layout]);

  useLayoutEffect(() => {
    if (!floorUniformsRef.current) return;
    const u = floorUniformsRef.current;
    u.uTileSize.value.set(floorTileConfig.tileWidth, floorTileConfig.tileHeight);
    u.uGroutWidth.value = floorTileConfig.groutWidth;
    u.uGroutColor.value.set(floorTileConfig.groutColor[0], floorTileConfig.groutColor[1], floorTileConfig.groutColor[2]);
    u.uTileOffset.value = floorTileConfig.layout === 'brick' ? 0.5 : 0.0;
  }, [floorTileConfig.tileWidth, floorTileConfig.tileHeight, floorTileConfig.groutWidth, floorTileConfig.groutColor, floorTileConfig.layout]);

  // ── 4. Apply Materials on Mesh Traverse ──
  useLayoutEffect(() => {
    // Scale envMapIntensity dynamically based on isNightMode
    const envScale = isNightMode ? 0.1 : 1.0;
    
    // Plaster Wall Material
    const plasterMaterial = new THREE.MeshPhysicalMaterial({
      map: wallDiff,
      normalMap: wallNor,
      roughnessMap: wallRough,
      roughness: 0.9,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.5, 0.5),
      envMapIntensity: 0.2 * envScale
    });

    // Travertine Vase/Pot Material
    const travertineMaterial = new THREE.MeshPhysicalMaterial({
      map: potDiff,
      normalMap: potNor,
      roughness: 0.85,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.8, 0.8),
      envMapIntensity: 0.3 * envScale
    });

    const porcelainMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: 0.18,
      metalness: 0.0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.35 * envScale,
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

    // Pure Anodized Satin Gold Material
    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C5A059'),
      metalness: 1.0,
      roughness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.8 * envScale
    });

    // Premium Realistic Tint Glass
    const luxuryGlassMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#EAF0F2'),
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      roughness: 0.02,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      envMapIntensity: 1.2 * envScale
    });

    // Perfect Mirror Material
    const mirrorMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      metalness: 1.0,
      roughness: 0.0,
      envMapIntensity: 1.0 * envScale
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
      envMapIntensity: 0.25 * envScale
    });

    // ── Helper to build shader-injected tile materials ──
    const createTileMaterial = (config, uniformsRef, namePrefix, textureKey) => {
      const activeSet = textureSets[textureKey] || textureSets.white;

      const mat = new THREE.MeshPhysicalMaterial({
        map: activeSet.diff,
        normalMap: activeSet.nor,
        roughnessMap: activeSet.rough,
        roughness: 0.08,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        normalScale: new THREE.Vector2(0.6, 0.6),
        envMapIntensity: 0.8 * envScale
      });

      const tileUniforms = {
        uTileSize:   { value: new THREE.Vector2(config.tileWidth, config.tileHeight) },
        uGroutWidth: { value: config.groutWidth },
        uGroutColor: { value: new THREE.Vector3(config.groutColor[0], config.groutColor[1], config.groutColor[2]) },
        uTileOffset: { value: config.layout === 'brick' ? 0.5 : 0.0 },
      };

      mat.customProgramCacheKey = () => `tile_grid_${namePrefix}_${textureKey}`;

      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, tileUniforms);
        uniformsRef.current = shader.uniforms;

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

          float groutMask = 0.0;
          `
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>

          vec3 absN = abs(vWorldNormal_custom);
          vec2 tileUV;
          if (absN.y > absN.x && absN.y > absN.z) {
            tileUV = vWorldPosition.xz;
          } else if (absN.x > absN.z) {
            tileUV = vWorldPosition.zy;
          } else {
            tileUV = vWorldPosition.xy;
          }

          vec2 tileCoord = tileUV / uTileSize;

          if (uTileOffset > 0.01) {
            float row = floor(tileCoord.y);
            tileCoord.x += uTileOffset * mod(row, 2.0);
          }

          vec2 f = fract(tileCoord);
          vec2 groutHalf = (uGroutWidth * 0.5) / uTileSize;
          vec2 fw = fwidth(tileCoord);

          float gx = 1.0 - smoothstep(groutHalf.x - fw.x, groutHalf.x + fw.x, f.x)
                         + smoothstep(1.0 - groutHalf.x - fw.x, 1.0 - groutHalf.x + fw.x, f.x);
          float gy = 1.0 - smoothstep(groutHalf.y - fw.y, groutHalf.y + fw.y, f.y)
                         + smoothstep(1.0 - groutHalf.y - fw.y, 1.0 - groutHalf.y + fw.y, f.y);

          groutMask = clamp(gx + gy, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uGroutColor, groutMask);
          `
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.85, groutMask);
          `
        );
      };

      return mat;
    };

    // Instantiate separate floor and independent wall side materials
    const leftWallTileMaterial = createTileMaterial(wallTileConfig, wallLeftUniformsRef, 'wall_left', wallTileConfig.textureLeft);
    const backLeftWallTileMaterial = createTileMaterial(wallTileConfig, wallBackLeftUniformsRef, 'wall_backleft', wallTileConfig.textureBackLeft);
    const backRightWallTileMaterial = createTileMaterial(wallTileConfig, wallBackRightUniformsRef, 'wall_backright', wallTileConfig.textureBackRight);
    
    const floorTileMaterial = createTileMaterial(floorTileConfig, floorUniformsRef, 'floor', floorTileConfig.textureSet);

    // Warm Emissive LED Architectural Strip Material
    const luminousStripMaterial = new THREE.MeshPhysicalMaterial({
      color: isNightMode ? new THREE.Color('#FFD2A0') : new THREE.Color('#EAE6DF'),
      roughness: 0.2,
      metalness: 0.0,
      emissive: new THREE.Color('#FFB877'), // Highly premium, elegant 2400K architectural candlelight warm-gold
      emissiveIntensity: isNightMode ? 3.2 : 0.0, // Subdued, refined glow that accents detail without blowing out
      toneMapped: false
    });

    scene.traverse((child) => {
      if (!child.isMesh) return;

      child.castShadow = true;
      child.receiveShadow = true;

      const name       = (child.name        || '').toLowerCase();
      const parentName = (child.parent?.name || '').toLowerCase();
      const has = (term) => name.includes(term) || parentName.includes(term);

      // ── 0. Separate Floor vs Wall Tiles (Configured Independently) ──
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
      // Fallback matching for generalized tiles
      if (has('tile') || has('wall_tile')) {
        child.material = leftWallTileMaterial;
        return;
      }

      // ── A. Flush Buttons & Plates / Metal Controls -> Gold ──
      if (has('button') || has('control') || has('plate') || has('flush_button')) {
        child.material = goldMaterial;
        return;
      }

      // ── B. Faucets, Showers, Valves, Glass Tracks, Riser Rails & Window Frames -> Gold ──
      if (
        has('tap')       || has('shower')    || has('hose')   ||
        has('faucet')    || has('rail')      || has('handle') ||
        has('frame')     || has('cylinder')  || has('circle') ||
        has('holder')    || has('nurbspath')
      ) {
        child.material = goldMaterial;
        return;
      }

      // ── C. Bathtub, Toilet Body & Seat, Wash Basin -> Procedural White Marble / Porcelain ──
      if (
        name === 'body'   || name === 'washbasin' || name === 'seat' ||
        name === 'tub org' || name === 'tub_org'  ||
        has('toilet') || has('tub')   || has('wash') ||
        has('basin')  || has('sink')  || has('seat') || has('body')
      ) {
        child.material = porcelainMaterial;
        return;
      }

      // ── D. Glass Enclosures & Windows -> Realistic Architectural Tint Glass ──
      if (has('glass') || has('panel')) {
        child.material = luxuryGlassMaterial;
        return;
      }

      // ── E. Mirrors ──
      if (has('mirror')) {
        child.material = mirrorMaterial;
        return;
      }

      // ── F. Plant Pot / Vase -> Travertine ──
      if (has('pot') || has('vase') || has('clay')) {
        child.material = travertineMaterial;
        return;
      }

      // ── G. Foliage (Plant Leaves) ──
      if (has('leaf') || has('plant') || has('monstera')) {
        child.material = leafMaterial;
        return;
      }

      // ── H. Luminous LED Architectural Backlight Strips ──
      if (has('luminous') || has('strip')) {
        child.material = luminousStripMaterial;
        return;
      }

      // ── I. Left Wall, Right Wall, Back Wall, Floor Base -> Plaster Wall Texture ──
      if (
        !has('tile') &&
        (has('left_wall') || has('right_wall') || has('back_wall') ||
         has('floor_base') || has('floorbase') || has('wall'))
      ) {
        child.material = plasterMaterial;
        return;
      }

      // ── J. Vanity Base / Wood Details ──
      if (has('vanity') || has('cabinet') || has('wood')) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#E3DCCF'),
          roughness: 0.65,
          metalness: 0.0
        });
        return;
      }

      // Default fallback
      child.material = plasterMaterial;
    });
  }, [scene, wallDiff, wallNor, wallRough, potDiff, potNor, porcDiff, porcNor, porcRough, leafDiff, leafNor, leafRough, isNightMode, textureSets, wallTileConfig.textureLeft, wallTileConfig.textureBackLeft, wallTileConfig.textureBackRight, floorTileConfig.textureSet]);

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <primitive object={scene} />
      {showDimensions && (
        <CADGuidelines 
          wallTileConfig={wallTileConfig} 
          floorTileConfig={floorTileConfig} 
        />
      )}
    </group>
  );
}

useGLTF.preload('/bathroom.glb');
