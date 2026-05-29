import React, { useLayoutEffect } from 'react';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';

export default function ShowroomScene({ isNightMode }) {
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

  // ── 3. Configure Texture Wrapping & Scales (Ensures realistic tiling sizes) ──
  useLayoutEffect(() => {
    // Plaster Wall repeat configuration (tiled 4x4 across large wall meshes)
    [wallDiff, wallNor, wallRough].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      tex.colorSpace = THREE.SRGBColorSpace;
    });

    // Porcelain repeats (subtle smooth microscopic porcelain detailing)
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
  }, [wallDiff, wallNor, wallRough, porcDiff, porcNor, porcRough, potDiff, potNor, leafDiff, leafNor, leafRough]);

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
      normalScale: new THREE.Vector2(0.5, 0.5), // Subtle plaster bump depth
    });

    // Travertine Vase/Pot Material
    const travertineMaterial = new THREE.MeshPhysicalMaterial({
      map: potDiff,
      normalMap: potNor,
      roughness: 0.85,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.8, 0.8) // Tactile porous stone relief
    });

    // Premium Satin-Glaze Procedural 3D White Marble Material (Tub, Toilet, Washbasin)
    // We use a high-fidelity satin-matte base to make the procedural veins clearly visible,
    // and soft, quiet reflections to prevent harsh, distorted environment reflections from looking like stripes!
    const porcelainMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: 0.18,          // Soft satin-matte base prevents reflection washouts
      metalness: 0.0,
      clearcoat: 0.3,           // Subtle, highly realistic luxury glaze
      clearcoatRoughness: 0.1,  // Softens mirror reflections
      envMapIntensity: 0.35 * envScale, // Quieter environment reflections allow the orange glow to reflect beautifully
      // Night mode: subtle self-luminosity to prevent ceramic going pitch black with minimal scene light.
      // Real white glazed ceramic reflects ambient photons even in very dark rooms — this mimics that.
      emissive: new THREE.Color('#FFFFFF'),
      emissiveIntensity: isNightMode ? 0.12 : 0.0,
    });

    // CRITICAL: Force a unique WebGL program cache key so Three.js compiles this as a separate program.
    // We include isNightMode so day and night get distinct compiled shaders (different emissive state).
    porcelainMaterial.customProgramCacheKey = () => `procedural_marble_${isNightMode ? 'night' : 'day'}`;

    porcelainMaterial.onBeforeCompile = (shader) => {
      // 1. Inject Local Position Varying in Vertex Shader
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

      // 2. Inject 3D Noise and Marble color logic in Fragment Shader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vLocalPosition;

        // Numerically stable 3D Noise for Mobile & Desktop GPUs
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

        // Multi-frequency fractional Brownian motion (fBm) noise (fully unrolled for peak mobile speed)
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
        
        // Procedural Volumetric Marble Veins (Carrara Style)
        // Using local coordinates scaled perfectly to prevent any stretching
        vec3 marblePos = vLocalPosition * 4.5;
        
        // fBm noise octave
        float n = marbleNoise(marblePos);
        
        // Advanced metamorphic vein perturbation (sinewave turbulence)
        float veinVal = sin(marblePos.y * 1.5 + marblePos.x * 0.8 + n * 4.0);
        veinVal = abs(veinVal);
        veinVal = smoothstep(0.08, 0.45, veinVal);
        
        // Carrara soft color blending palette
        vec3 marbleBase = vec3(0.98, 0.98, 0.97);       // Pristine white base
        vec3 marbleVeinSoft = vec3(0.85, 0.85, 0.84);   // Soft warm grey cloudy shadows
        vec3 marbleVeinSharp = vec3(0.40, 0.40, 0.39);  // Sharp charcoal cracks
        
        // Mix base with soft cloudy grey veins
        vec3 finalMarbleColor = mix(marbleVeinSoft, marbleBase, veinVal);
        
        // Fine secondary veins for high-fidelity calcite details
        float fineCrack = abs(noise3D(marblePos * 4.0 + vec3(3.3)));
        fineCrack = 1.0 - smoothstep(0.015, 0.045, fineCrack);
        
        // Overlay fine charcoal cracks
        finalMarbleColor = mix(finalMarbleColor, marbleVeinSharp, fineCrack * 0.35);
        
        diffuseColor.rgb = finalMarbleColor;
        `
      );
    };

    // Pure Anodized Satin Gold Material (Faucets, Showers, Window/Shower Frames, Controls)
    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C5A059'), // Premium champagne brass gold
      metalness: 1.0,
      roughness: 0.25, // Sleek brushed metal sheen
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.8 * envScale // Reduced environment reflection intensity for balanced high-contrast lighting
    });

    // Premium Realistic Tint Glass (Visible, highly reflective, refractive)
    const luxuryGlassMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DFE6E8'), // Luxury soft architectural grey-blue tint
      transparent: true,
      opacity: 0.25,             // Fully visible sheet boundary
      roughness: 0.08,           // Tiny surface micro-scatters
      metalness: 0.1,            // Sleek specular reflection base
      transmission: 0.6,         // Less transparent, gorgeous volumetric density
      thickness: 1.2,            // Volumetric refraction thickness
      ior: 1.52,                 // Index of refraction matching crown glass
      clearcoat: 1.0,            // Mirror front specular highlights
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.2 * envScale // Reduced environment intensity prevents glass reflection overlay washouts
    });

    // Perfect Mirror Material
    const mirrorMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      metalness: 1.0,
      roughness: 0.0,
      envMapIntensity: 1.0 * envScale // Softened environment mirror reflections
    });

    // Foliage Leaf Material (Plants)
    const leafMaterial = new THREE.MeshPhysicalMaterial({
      map: leafDiff,
      normalMap: leafNor,
      roughnessMap: leafRough,
      roughness: 0.35,
      metalness: 0.0,
      transmission: 0.35, // Glowing backlit translucency
      thickness: 0.08,
      side: THREE.DoubleSide
    });

    // Clean Vitrified Tile Baseline Material (Pre-texture placeholder with premium glazed gloss)
    const baselineTileMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FAF8F5'), // Warm white glazed backboard
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 0.8 * envScale // Reduced envMapIntensity lets indirect backlights paint wall tiles with warm orange glow
    });

    // Warm Emissive LED Architectural Strip Material (Translucent Frosted Lens Cover + Emissive Core)
    // To achieve a rich, luxurious orange glow at high emissive intensities under ACES tone mapping,
    // we use a deep vermilion/red-orange base color (#FF2A00). High-intensity exposure shifts red-orange
    // into a gorgeous golden-orange glow, preventing the classic WebGL shift to yellow!
    const luminousStripMaterial = new THREE.MeshPhysicalMaterial({
      color: isNightMode ? new THREE.Color('#FF6F00') : new THREE.Color('#EAE6DF'), // Rich orange when glowing, frosted cover when off
      transparent: true,
      opacity: 0.8,                         // Frosted diffuser cover
      roughness: 0.2,
      metalness: 0.0,
      emissive: new THREE.Color('#FF2A00'), // Deep saturated vermilion red-orange (shifts perfectly to rich orange under high bloom!)
      emissiveIntensity: isNightMode ? 16.0 : 0.0, // High-intensity backlight glow in night mode, off in day mode
      toneMapped: false                     // Enables rich HDR bloom
    });

    scene.traverse((child) => {
      if (!child.isMesh) return;

      // Enable soft shadow mapping
      child.castShadow = true;
      child.receiveShadow = true;

      const name       = (child.name        || '').toLowerCase();
      // parent name check: when a node has >1 primitive, Three.js creates a Group
      // and the Mesh children get auto-generated names like "Cube.011_0".
      // Checking the parent's name catches those cases too.
      const parentName = (child.parent?.name || '').toLowerCase();

      // Helper: matches if EITHER the mesh name OR its parent group name contains the term
      const has = (term) => name.includes(term) || parentName.includes(term);

      // ── 0. Tiles (Wall Tiles & Floor Tiles) -> Clean Glazed Tile Baseline ──
      // CRITICAL: checked first so nothing else can steal tile meshes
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
      // Exact mesh-name matches for single-primitive nodes (fastest path).
      // has() parent-name fallback catches multi-primitive Group children (seat=2 prims, tub org=3 prims)
      // whose Three.js auto-names (e.g. "Plane.015_0") never match substring checks on child.name alone.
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
      // Double-locked: never apply plaster to anything with 'tile' in name or parent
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
  }, [scene, wallDiff, wallNor, wallRough, potDiff, potNor, porcDiff, porcNor, porcRough, leafDiff, leafNor, leafRough, isNightMode]);

  return <primitive object={scene} rotation={[0, Math.PI / 2, 0]} />;
}

useGLTF.preload('/bathroom.glb');
