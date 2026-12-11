import { useMemo } from 'react';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

interface FloatingSpicesProps {
  category: 'veg' | 'non-veg';
}

export function FloatingSpices({ category }: FloatingSpicesProps) {
  const isVeg = category === 'veg';

  // Memoize geometries to avoid recreating on every render
  const { chilliGeometry, stemGeometry, garlicGeometry, mangoGeometry, skinGeometry, leafShape, seedGeometry } = useMemo(() => {
    // (a) Chilli curve & tube geometry
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.22, 0),
      new THREE.Vector3(0.04, -0.05, 0.02),
      new THREE.Vector3(0.1, 0.1, 0),
      new THREE.Vector3(0.14, 0.22, -0.02),
    ]);
    const chilliGeo = new THREE.TubeGeometry(curve, 20, 0.045, 8, false);
    const stemGeo = new THREE.CylinderGeometry(0.015, 0.025, 0.1, 6);

    // (c) Garlic clove lathe geometry (teardrop)
    const points: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const y = (t - 0.5) * 0.35;
      const r = Math.sin(t * Math.PI) * 0.12 * (1 - t * 0.4);
      points.push(new THREE.Vector2(Math.max(0, r), y));
    }
    const garlicGeo = new THREE.LatheGeometry(points, 12);

    // (b) Raw mango chunk (faceted dodecahedron + skin patch)
    const mangoGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const skinGeo = new THREE.BoxGeometry(0.15, 0.03, 0.15);

    // (d) Curry leaf shape
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.16);
    shape.quadraticCurveTo(0.09, -0.02, 0.04, 0.14);
    shape.quadraticCurveTo(0, 0.2, 0, 0.24);
    shape.quadraticCurveTo(-0.02, 0.2, -0.04, 0.14);
    shape.quadraticCurveTo(-0.09, -0.02, 0, -0.16);

    // (e) Tiny seed geometry
    const seedGeo = new THREE.SphereGeometry(1, 8, 8);

    return {
      chilliGeometry: chilliGeo,
      stemGeometry: stemGeo,
      garlicGeometry: garlicGeo,
      mangoGeometry: mangoGeo,
      skinGeometry: skinGeo,
      leafShape: shape,
      seedGeometry: seedGeo,
    };
  }, []);

  return (
    <group>
      {/* (a) Curved Tapered Red Dried Chillies */}
      <Float speed={2.4} rotationIntensity={1.2} floatIntensity={0.8}>
        <group position={[-1.75, 0.75, 0.35]} rotation={[0.4, 0.2, 0.7]}>
          <mesh geometry={chilliGeometry}>
            <meshStandardMaterial color="#b91c1c" roughness={0.3} />
          </mesh>
          <mesh geometry={stemGeometry} position={[0, -0.22, 0]} rotation={[0, 0, 0.2]}>
            <meshStandardMaterial color="#15803d" roughness={0.5} />
          </mesh>
        </group>
      </Float>

      <Float speed={1.9} rotationIntensity={1.4} floatIntensity={0.9}>
        <group position={[1.8, -0.55, 0.25]} rotation={[-0.5, 0.4, -0.8]}>
          <mesh geometry={chilliGeometry}>
            <meshStandardMaterial color="#991b1b" roughness={0.35} />
          </mesh>
          <mesh geometry={stemGeometry} position={[0, -0.22, 0]} rotation={[0, 0, -0.2]}>
            <meshStandardMaterial color="#166534" roughness={0.5} />
          </mesh>
        </group>
      </Float>

      {/* (b) Faceted Raw Mango Pickle Chunks */}
      <Float speed={2.1} rotationIntensity={1.0} floatIntensity={0.7}>
        <group position={[1.65, 0.85, -0.2]} rotation={[0.3, 0.5, -0.4]}>
          <mesh geometry={mangoGeometry}>
            <meshStandardMaterial color="#facc15" roughness={0.4} />
          </mesh>
          <mesh geometry={skinGeometry} position={[0.07, 0, 0]} rotation={[0, 0, 0.2]}>
            <meshStandardMaterial color="#15803d" roughness={0.3} />
          </mesh>
        </group>
      </Float>

      <Float speed={1.8} rotationIntensity={1.1} floatIntensity={0.65}>
        <group position={[-1.5, -0.2, -0.4]} rotation={[-0.4, -0.2, 0.6]}>
          <mesh geometry={mangoGeometry}>
            <meshStandardMaterial color="#eab308" roughness={0.4} />
          </mesh>
          <mesh geometry={skinGeometry} position={[0, 0.07, 0]} rotation={[-0.2, 0, 0]}>
            <meshStandardMaterial color="#166534" roughness={0.3} />
          </mesh>
        </group>
      </Float>

      {/* (c) Teardrop-Shaped Cream-White Garlic Cloves */}
      <Float speed={1.7} rotationIntensity={1.1} floatIntensity={0.6}>
        <mesh geometry={garlicGeometry} position={[-1.6, -0.75, 0.4]} scale={[1.2, 1.4, 1.2]} rotation={[-0.2, 0.3, 0.5]}>
          <meshStandardMaterial color="#f5ebe0" roughness={0.45} />
        </mesh>
      </Float>

      <Float speed={2.3} rotationIntensity={0.8} floatIntensity={0.7}>
        <mesh geometry={garlicGeometry} position={[0.9, 1.1, 0.3]} scale={[1.1, 1.3, 1.1]} rotation={[0.5, -0.4, 0.2]}>
          <meshStandardMaterial color="#fdfbf7" roughness={0.4} />
        </mesh>
      </Float>

      {/* (d) Curved Glossy Green Curry Leaves (Karivepaku) */}
      <Float speed={2.6} rotationIntensity={1.5} floatIntensity={0.85}>
        <mesh position={[-1.45, 0.05, 0.75]} rotation={[0.5, 0.4, 0.3]}>
          <shapeGeometry args={[leafShape]} />
          <meshStandardMaterial color={isVeg ? '#15803d' : '#4d7c0f'} roughness={0.25} side={THREE.DoubleSide} />
        </mesh>
      </Float>

      <Float speed={2.2} rotationIntensity={1.3} floatIntensity={0.75}>
        <mesh position={[1.55, 0.15, 0.65]} rotation={[-0.4, -0.3, -0.4]}>
          <shapeGeometry args={[leafShape]} />
          <meshStandardMaterial color={isVeg ? '#166534' : '#65a30d'} roughness={0.25} side={THREE.DoubleSide} />
        </mesh>
      </Float>

      {/* (e) Very Tiny Mustard / Fenugreek Seed Specks (scale ~0.04) */}
      <Float speed={3} floatIntensity={0.5}>
        <mesh geometry={seedGeometry} position={[-1.25, 1.15, 0.5]} scale={0.04}>
          <meshStandardMaterial color="#ca8a04" roughness={0.3} />
        </mesh>
      </Float>
      <Float speed={2.8} floatIntensity={0.6}>
        <mesh geometry={seedGeometry} position={[1.35, -0.95, 0.5]} scale={0.04}>
          <meshStandardMaterial color="#1c1917" roughness={0.35} />
        </mesh>
      </Float>
      <Float speed={3.2} floatIntensity={0.4}>
        <mesh geometry={seedGeometry} position={[0.4, -1.2, 0.4]} scale={0.04}>
          <meshStandardMaterial color="#a16207" roughness={0.3} />
        </mesh>
      </Float>
    </group>
  );
}
