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

    // High-Gloss Procedural 3D White Marble Material (Tub, Toilet, Washbasin)
    // Completely immune to UV stretching since it generates 3D volumetric noise veins!
    const porcelainMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: 0.05,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.8
    });

    porcelainMaterial.onBeforeCompile = (shader) => {
      // 1. Inject World Position Varying in Vertex Shader
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vWorldPosition;
        `
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
        #include <worldpos_vertex>
        vWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );

      // 2. Inject 3D Simplex Noise and Marble color logic in Fragment Shader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vWorldPosition;

        // Ashima Arts Simplex Noise 3D
        vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
        vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

        float snoise(vec3 v){
          const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
          const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);

          vec3 i  = floor(v + dot(v, C.yyy) );
          vec3 x0 =   v - i + dot(i, C.xxx) ;

          vec3 g = step(x0.yzx, x0.xyz);
          vec3 l = 1.0 - g;
          vec3 i1 = min( g.xyz, l.zxy );
          vec3 i2 = max( g.xyz, l.zxy );

          vec3 x1 = x0 - i1 + vec3(C.x);
          vec3 x2 = x0 - i2 + vec3(C.y);
          vec3 x3 = x0 - D.yyy;

          i = mod(i, 289.0 );
          vec4 p = permute( permute( permute(
                     i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                   + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
                   + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));

          float n_ = 1.0/7.0;
          vec3  ns = n_ * D.wyz - D.xzx;

          vec4 j = p - 49.0 * floor(p * ns.z *ns.z);

          vec4 x_ = floor(j * ns.z);
          vec4 y_ = floor(j - 7.0 * x_ );

          vec4 x = x_ *ns.x + ns.yyyy;
          vec4 y = y_ *ns.x + ns.yyyy;
          vec4 h = 1.0 - abs(x) - abs(y);

          vec4 b0 = vec4( x.xy, y.xy );
          vec4 b1 = vec4( x.zw, y.zw );

          vec4 s0 = floor(b0)*2.0 + 1.0;
          vec4 s1 = floor(b1)*2.0 + 1.0;
          vec4 sh = -step(h, vec4(0.0));

          vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
          vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;

          vec3 p0 = vec3(a0.xy,h.x);
          vec3 p1 = vec3(a0.zw,h.y);
          vec3 p2 = vec3(a1.xy,h.z);
          vec3 p3 = vec3(a1.zw,h.w);

          vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
          p0 *= norm.x;
          p1 *= norm.y;
          p2 *= norm.z;
          p3 *= norm.w;

          vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
          m = m * m;
          return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1),
                                        dot(p2,x2), dot(p3,x3) ) );
        }
        `
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        
        // Procedural Volumetric Marble Veins (Carrara Style)
        vec3 marblePos = vWorldPosition * 2.0; // scale/density of veins
        
        // Simplex Noise octaves
        float n1 = snoise(marblePos * 0.7);
        float n2 = snoise(marblePos * 1.5 + vec3(1.0, 2.0, 3.0));
        float n3 = snoise(marblePos * 3.0 - vec3(4.0, 5.0, 6.0));
        
        // High-end metamorphic vein perturbation
        float veinVal = sin(marblePos.y * 1.2 + marblePos.x * 0.6 + n1 * 2.2 + n2 * 0.7);
        veinVal = abs(veinVal);
        veinVal = smoothstep(0.06, 0.45, veinVal);
        
        // Carrara palette
        vec3 marbleBase = vec3(0.98, 0.98, 0.97);       // Soft luxurious white base
        vec3 marbleVeinSoft = vec3(0.86, 0.86, 0.85);   // Soft warm grey cloudy shadows
        vec3 marbleVeinSharp = vec3(0.45, 0.45, 0.44);  // Distinct sharp charcoal veins
        
        // Blend broad veins
        vec3 finalMarbleColor = mix(marbleVeinSoft, marbleBase, veinVal);
        
        // Fine secondary veins
        float fineCrack = abs(snoise(marblePos * 6.0 + vec3(4.2)));
        fineCrack = 1.0 - smoothstep(0.015, 0.04, fineCrack);
        
        // Blend in sharp calcite cracks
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
