import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import { JarWeight, PickleProduct } from '../data/pickles';

interface PickleJarProps {
  product: PickleProduct;
  lidOpen?: boolean;
  selectedWeight?: JarWeight;
}

export function PickleJar({
  product,
  lidOpen = false,
  selectedWeight = '500g',
}: PickleJarProps) {
  const jarGroupRef = useRef<THREE.Group>(null);
  const lidGroupRef = useRef<THREE.Group>(null);

  const labelTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = product.labelBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#c59b27';
    ctx.fillRect(0, 18, canvas.width, 10);
    ctx.fillRect(0, canvas.height - 28, canvas.width, 10);

    const cx = 512;

    ctx.fillStyle = '#5c4033';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAVANI PICKLES', cx, 85);

    const isVeg = product.category === 'veg';
    const badgeColor = isVeg ? '#15803d' : '#b91c1c';
    const boxSize = 34;
    const boxX = cx - boxSize / 2;
    const boxY = 108;

    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(boxX, boxY, boxSize, boxSize);

    ctx.fillStyle = badgeColor;
    ctx.beginPath();
    ctx.arc(cx, boxY + boxSize / 2, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1f1209';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(product.name.toUpperCase(), cx, 215);

    ctx.fillStyle = badgeColor;
    ctx.font = 'italic 28px Georgia, serif';
    ctx.fillText(product.subtitle, cx, 262);

    ctx.strokeStyle = '#c59b27';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 170, 292);
    ctx.lineTo(cx + 170, 292);
    ctx.stroke();

    ctx.fillStyle = '#4a3525';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      `${isVeg ? '100% PURE VEG' : 'NON-VEG SPECIAL'}  •  ${product.spiceLevel.toUpperCase()}  •  NET WT. ${selectedWeight}`,
      cx,
      340
    );

    ctx.fillStyle = '#785a46';
    ctx.font = '18px sans-serif';
    ctx.fillText('Small Batch • Sun-Cured • Zero Artificial Preservatives', cx, 395);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, [product, selectedWeight]);

  useFrame((state, delta) => {
    if (jarGroupRef.current) {
      jarGroupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.28;

      const targetScale =
        selectedWeight === '250g' ? 0.9 : selectedWeight === '1kg' ? 1.12 : 1.0;
      const nextScale = THREE.MathUtils.lerp(
        jarGroupRef.current.scale.x,
        targetScale,
        delta * 6
      );
      jarGroupRef.current.scale.set(nextScale, nextScale, nextScale);
    }

    if (lidGroupRef.current) {
      const targetY = lidOpen ? 1.85 : 1.32;
      const targetTilt = lidOpen ? 0.25 : 0;
      lidGroupRef.current.position.y = THREE.MathUtils.lerp(
        lidGroupRef.current.position.y,
        targetY,
        delta * 6
      );
      lidGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        lidGroupRef.current.rotation.z,
        targetTilt,
        delta * 6
      );
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.15} floatIntensity={0.4}>
      <group ref={jarGroupRef} position={[0, -0.2, 0]}>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 2.05, 36]} />
          <meshStandardMaterial color={product.masalaColor} roughness={0.55} />
        </mesh>

        <mesh position={[0, 0.96, 0]}>
          <cylinderGeometry args={[0.91, 0.91, 0.12, 36]} />
          <meshPhysicalMaterial
            color={product.oilColor}
            roughness={0.12}
            transmission={0.45}
            thickness={0.3}
          />
        </mesh>

        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[1.02, 1.02, 2.4, 48]} />
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.35}
            roughness={0.08}
            metalness={0.05}
            ior={1.5}
            reflectivity={0.9}
          />
        </mesh>

        <mesh position={[0, 1.22, 0]}>
          <cylinderGeometry args={[0.88, 0.96, 0.22, 48]} />
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.45}
            roughness={0.1}
          />
        </mesh>

        <mesh position={[0, -0.02, 0]} rotation={[0, Math.PI, 0]}>
          <cylinderGeometry args={[1.026, 1.026, 1.38, 48, 1, true]} />
          <meshStandardMaterial map={labelTexture} roughness={0.4} />
        </mesh>

        <group ref={lidGroupRef} position={[0, 1.32, 0]}>
          <mesh>
            <cylinderGeometry args={[0.93, 0.93, 0.24, 48]} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.86, 0.93, 0.04, 48]} />
            <meshStandardMaterial color="#e5c158" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      </group>
    </Float>
  );
}