import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Sparkles } from "@react-three/drei";

function GoldSculpture() {
  const meshRef = useRef();
  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.45;
      meshRef.current.rotation.x += delta * 0.15;
    }
  });

  return (
    <Float speed={2.2} rotationIntensity={0.8} floatIntensity={1.2}>
      <mesh ref={meshRef} scale={1.35}>
        <torusKnotGeometry args={[0.9, 0.28, 128, 32]} />
        <meshStandardMaterial
          color="#D4AF37"
          metalness={0.85}
          roughness={0.18}
          emissive="#3b2c08"
          emissiveIntensity={0.25}
        />
      </mesh>
    </Float>
  );
}

function AccentRing() {
  const ringRef = useRef();
  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.35;
    }
  });

  return (
    <Float speed={1.5} floatIntensity={0.8}>
      <mesh ref={ringRef} position={[0, 0, -0.5]} rotation={[0.5, 0.4, 0]}>
        <torusGeometry args={[1.95, 0.045, 24, 100]} />
        <meshStandardMaterial
          color="#60a5fa"
          metalness={0.9}
          roughness={0.15}
          emissive="#1d4ed8"
          emissiveIntensity={0.4}
        />
      </mesh>
    </Float>
  );
}

export default function Hero3DCanvas() {
  return (
    <div className="w-full h-full min-h-[220px]">
      <Canvas camera={{ position: [0, 0, 5.2], fov: 45 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 5, 5]} intensity={1.8} color="#fff7d6" />
        <pointLight position={[-4, -3, 3]} intensity={1.4} color="#60a5fa" />
        <GoldSculpture />
        <AccentRing />
        <Sparkles count={45} scale={6} size={2.2} speed={0.4} color="#D4AF37" />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.8} />
      </Canvas>
    </div>
  );
}
