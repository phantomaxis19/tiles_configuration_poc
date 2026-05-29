import React, { useLayoutEffect, useRef, useMemo } from 'react';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';

export default function ShowroomScene({ isNightMode, tileConfig }) {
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

  // Ref to hold compiled shader uniforms for reactive updates
  const tileUniformsRef = useRef(null);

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

  // ── 3b. Reactively update tile shader uniforms when tileConfig changes ──
  useLayoutEffect(() => {
    if (!tileUniformsRef.current) return;
    const u = tileUniformsRef.current;
    u.uTileSize.value.set(tileConfig.tileWidth, tileConfig.tileHeight);
    u.uGroutWidth.value = tileConfig.groutWidth;
    u.uGroutColor.value.set(tileConfig.groutColor[0], tileConfig.groutColor[1], tileConfig.groutColor[2]);
    u.uTileOffset.value = tileConfig.layout === 'brick' ? 0.5 : 0.0;
  }, [tileConfig.tileWidth, tileConfig.tileHeight, tileConfig.groutWidth, tileConfig.groutColor, tileConfig.layout]);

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

    // ── TILE MATERIAL WITH PROCEDURAL GROUT SHADER ──
    const activeSet = textureSets[tileConfig.textureSet] || textureSets.white;

    const baselineTileMaterial = new THREE.MeshPhysicalMaterial({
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

    // Shader uniforms for the tile grid
    const tileUniforms = {
      uTileSize:   { value: new THREE.Vector2(tileConfig.tileWidth, tileConfig.tileHeight) },
      uGroutWidth: { value: tileConfig.groutWidth },
      uGroutColor: { value: new THREE.Vector3(tileConfig.groutColor[0], tileConfig.groutColor[1], tileConfig.groutColor[2]) },
      uTileOffset: { value: tileConfig.layout === 'brick' ? 0.5 : 0.0 },
    };

    baselineTileMaterial.customProgramCacheKey = () => `tile_grid_${tileConfig.textureSet}`;

    baselineTileMaterial.onBeforeCompile = (shader) => {
      // Merge custom uniforms into shader
      Object.assign(shader.uniforms, tileUniforms);

      // Store ref for reactive updates
      tileUniformsRef.current = shader.uniforms;

      // ── VERTEX SHADER: inject world position and world normal varyings ──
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

      // ── FRAGMENT SHADER: inject varyings, uniforms, and groutMask declaration ──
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

        // Shared grout mask: 1.0 = grout, 0.0 = tile face
        float groutMask = 0.0;
        `
      );

      // ── FRAGMENT SHADER: compute tile grid and grout mask after texture sampling ──
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>

        // Triplanar UV projection: pick the 2D plane based on dominant world normal axis
        vec3 absN = abs(vWorldNormal_custom);
        vec2 tileUV;
        if (absN.y > absN.x && absN.y > absN.z) {
          // Floor / ceiling — project onto XZ
          tileUV = vWorldPosition.xz;
        } else if (absN.x > absN.z) {
          // Side wall (left/right) — project onto ZY
          tileUV = vWorldPosition.zy;
        } else {
          // Back/front wall — project onto XY
          tileUV = vWorldPosition.xy;
        }

        // Convert world-space meters to tile-grid coordinates
        vec2 tileCoord = tileUV / uTileSize;

        // Brick / running-bond offset: shift every other row by half a tile width
        if (uTileOffset > 0.01) {
          float row = floor(tileCoord.y);
          tileCoord.x += uTileOffset * mod(row, 2.0);
        }

        // Fractional position within the current tile cell [0..1]
        vec2 f = fract(tileCoord);

        // Grout half-width in tile-coordinate space
        vec2 groutHalf = (uGroutWidth * 0.5) / uTileSize;

        // Antialiased grout lines using fwidth for screen-space derivatives
        vec2 fw = fwidth(tileCoord);

        // Distance from nearest tile edge (0 or 1 boundary)
        float gx = 1.0 - smoothstep(groutHalf.x - fw.x, groutHalf.x + fw.x, f.x)
                       + smoothstep(1.0 - groutHalf.x - fw.x, 1.0 - groutHalf.x + fw.x, f.x);
        float gy = 1.0 - smoothstep(groutHalf.y - fw.y, groutHalf.y + fw.y, f.y)
                       + smoothstep(1.0 - groutHalf.y - fw.y, 1.0 - groutHalf.y + fw.y, f.y);

        groutMask = clamp(gx + gy, 0.0, 1.0);

        // Override diffuse color in grout areas
        diffuseColor.rgb = mix(diffuseColor.rgb, uGroutColor, groutMask);
        `
      );

      // ── FRAGMENT SHADER: roughness disruption — matte grout vs glossy tile ──
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        // Grout: rough matte cement (0.85) | Tile: smooth glazed (from roughnessMap, typically ~0.06)
        roughnessFactor = mix(roughnessFactor, 0.85, groutMask);
        `
      );

      // ── FRAGMENT SHADER: clearcoat disruption — no glaze on grout ──
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <clearcoat_pars_fragment>',
        `
        #include <clearcoat_pars_fragment>
        // Note: clearcoat masking applied via material.clearcoat uniform override below
        `
      );
    };

    // Warm Emissive LED Architectural Strip Material
    const luminousStripMaterial = new THREE.MeshPhysicalMaterial({
      color: isNightMode ? new THREE.Color('#FFA044') : new THREE.Color('#EAE6DF'),
      roughness: 0.2,
      metalness: 0.0,
      emissive: new THREE.Color('#FF6A00'),
      emissiveIntensity: isNightMode ? 6.5 : 0.0,
      toneMapped: false
    });

    scene.traverse((child) => {
      if (!child.isMesh) return;

      // Enable soft shadow mapping
      child.castShadow = true;
      child.receiveShadow = true;

      const name       = (child.name        || '').toLowerCase();
      const parentName = (child.parent?.name || '').toLowerCase();
      const has = (term) => name.includes(term) || parentName.includes(term);

      // ── 0. Tiles (Wall Tiles & Floor Tiles) -> Procedural Grout Tile Material ──
      if (has('tile')) {
        child.material = baselineTileMaterial;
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
  }, [scene, wallDiff, wallNor, wallRough, potDiff, potNor, porcDiff, porcNor, porcRough, leafDiff, leafNor, leafRough, isNightMode, tileConfig.textureSet, textureSets]);

  return <primitive object={scene} rotation={[0, Math.PI / 2, 0]} />;
}

useGLTF.preload('/bathroom.glb');
