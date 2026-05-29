import React, { useLayoutEffect } from 'react';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';

export default function ShowroomScene() {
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
    // Pre-declare materials to reuse GPU memory
    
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

    // High-Gloss White Porcelain Material (Tub, Toilet, Washbasin)
    const porcelainMaterial = new THREE.MeshPhysicalMaterial({
      map: porcDiff,
      normalMap: porcNor,
      roughnessMap: porcRough,
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.0
    });

    // Pure Anodized Satin Gold Material (Faucets, Showers, Window/Shower Frames, Controls)
    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C5A059'), // Premium champagne brass gold
      metalness: 1.0,
      roughness: 0.25, // Sleek brushed metal sheen
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.5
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
      envMapIntensity: 2.5       // Catch brilliant skylight reflections!
    });

    // Perfect Mirror Material
    const mirrorMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      metalness: 1.0,
      roughness: 0.0,
      envMapIntensity: 2.0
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
      envMapIntensity: 1.5
    });

    scene.traverse((child) => {
      if (!child.isMesh) return;

      // Enable soft shadow mapping
      child.castShadow = true;
      child.receiveShadow = true;

      const name = (child.name || '').toLowerCase();

      // ── 0. Tiles (Wall Tiles & Floor Tiles) -> Clean Glazed Tile Baseline ──
      // CRITICAL: We check this at the very beginning to absolutely guarantee no other checks (like wall/plaster) ever match it!
      if (name.includes('tile')) {
        child.material = baselineTileMaterial;
        return;
      }

      // ── A. Flush Buttons & Plates / Metal Controls -> Gold ──
      // Note: We only target controls/plates/buttons here, never the seat itself
      if (
        name.includes('button') || 
        name.includes('control') || 
        name.includes('plate') || 
        name.includes('flush_button')
      ) {
        child.material = goldMaterial;
        return;
      }

      // ── B. Faucets, Showers, Valves, Glass Tracks, Riser Rails & Window Frames -> Gold ──
      if (
        name.includes('tap') ||
        name.includes('shower') ||
        name.includes('hose') ||
        name.includes('faucet') ||
        name.includes('rail') ||
        name.includes('handle') ||
        name.includes('frame') ||
        name.includes('cylinder') ||
        name.includes('circle') ||
        name.includes('holder') ||
        name.includes('nurbspath')
      ) {
        child.material = goldMaterial;
        return;
      }

      // ── C. Bathtub, Toilet Body, Wash Basin, Flush Seat, Tub Org, & Body -> Ceramic White (Porcelain) ──
      if (
        name.includes('toilet') ||
        name.includes('tub') ||
        name.includes('wash') ||
        name.includes('basin') ||
        name.includes('sink') ||
        name.includes('seat') ||
        name.includes('body') ||
        name.includes('tub org') ||
        name.includes('tub_org')
      ) {
        child.material = porcelainMaterial;
        return;
      }

      // ── D. Glass Enclosures & Windows -> Realistic Architectural Tint Glass ──
      if (name.includes('glass') || name.includes('panel')) {
        child.material = luxuryGlassMaterial;
        return;
      }

      // ── E. Mirrors ──
      if (name.includes('mirror')) {
        child.material = mirrorMaterial;
        return;
      }

      // ── F. Plant Pot / Vase -> Travertine ──
      if (name.includes('pot') || name.includes('vase') || name.includes('clay')) {
        child.material = travertineMaterial;
        return;
      }

      // ── G. Foliage (Plant Leaves) ──
      if (name.includes('leaf') || name.includes('plant') || name.includes('monstera')) {
        child.material = leafMaterial;
        return;
      }

      // ── H. Left Wall, Right Wall, Back Wall, Floor Base -> Plaster Wall Texture ──
      // CRITICAL: Double-locked check to NEVER apply plaster wall texture to meshes with the "tile" word!
      if (
        !name.includes('tile') &&
        (
          name.includes('left_wall') ||
          name.includes('right_wall') ||
          name.includes('back_wall') ||
          name.includes('floor_base') ||
          name.includes('floorbase') ||
          name.includes('wall')
        )
      ) {
        child.material = plasterMaterial;
        return;
      }

      // ── I. Vanity Base / Wood Details ──
      if (name.includes('vanity') || name.includes('cabinet') || name.includes('wood')) {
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
  }, [scene, wallDiff, wallNor, wallRough, potDiff, potNor, porcDiff, porcNor, porcRough, leafDiff, leafNor, leafRough]);

  return <primitive object={scene} rotation={[0, Math.PI / 2, 0]} />;
}

useGLTF.preload('/bathroom.glb');
