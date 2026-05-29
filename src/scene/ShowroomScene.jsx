import React, { useLayoutEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export default function ShowroomScene() {
  // Load the optimized bathroom GLB model
  const { scene } = useGLTF('/bathroom.glb');

  useLayoutEffect(() => {
    // Traverse the scene and assign pristine baseline luxury PBR materials
    scene.traverse((child) => {
      if (!child.isMesh) return;

      // Enable premium soft shadow casting and receiving
      child.castShadow = true;
      child.receiveShadow = true;

      const name = (child.name || '').toLowerCase();

      // ── 1. Faucets, Showers, Valves & Structural Frames: Satin Gold ──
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
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#C5A059'), // Champagne warm gold
          metalness: 1.0,
          roughness: 0.25, // Soft satin brushed sheen
          clearcoat: 1.0,  // Luxury coat glaze
          clearcoatRoughness: 0.05,
          envMapIntensity: 1.5
        });
        return;
      }

      // ── 2. Bathtub, Toilet & Basin Bodies: Glossy Porcelain ──
      if (
        name.includes('toilet') ||
        name.includes('tub') ||
        name.includes('wash') ||
        name.includes('basin') ||
        name.includes('seat') ||
        name.includes('flush') ||
        name.includes('sink')
      ) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#FFFFFF'),
          roughness: 0.08,
          metalness: 0.0,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          envMapIntensity: 1.0
        });
        return;
      }

      // ── 3. Mirrors: Perfect Chrome Reflections ──
      if (name.includes('mirror')) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#FFFFFF'),
          metalness: 1.0,
          roughness: 0.0,
          envMapIntensity: 2.0
        });
        return;
      }

      // ── 4. Shower Enclosures & Windows: Satin Glass ──
      if (name.includes('glass') || name.includes('window_glass')) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#FFFFFF'),
          transparent: true,
          opacity: 0.2,
          roughness: 0.05,
          metalness: 0.1,
          transmission: 0.9,
          ior: 1.5,
          envMapIntensity: 1.5
        });
        return;
      }

      // ── 5. Wooden Vanity Base / Cabinets ──
      if (name.includes('vanity') || name.includes('cabinet') || name.includes('wood')) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#E3DCCF'), // Light warm clay/cashmere wood
          roughness: 0.6,
          metalness: 0.0
        });
        return;
      }

      // ── 6. Green Leaves (Indoor Plants) ──
      if (name.includes('leaf') || name.includes('plant') || name.includes('monstera')) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#4E5A44'), // Editorial organic sage green
          roughness: 0.4,
          metalness: 0.0,
          transmission: 0.35, // Allows light to glow through backlit leaves
          thickness: 0.1,
          side: THREE.DoubleSide
        });
        return;
      }

      // ── 7. Plant Pot ──
      if (name.includes('pot') || name.includes('clay')) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#D3CBBF'), // Textured warm stone plaster
          roughness: 0.9,
          metalness: 0.0
        });
        return;
      }

      // ── 8. Default Walls & Floors (Matte Plaster Backdrop) ──
      child.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#E8E3DA'), // Soft plaster warm cream
        roughness: 0.85,
        metalness: 0.0
      });
    });
  }, [scene]);

  // Render the scene rotated properly
  return <primitive object={scene} rotation={[0, Math.PI / 2, 0]} />;
}

// Preload the model asset
useGLTF.preload('/bathroom.glb');
