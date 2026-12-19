import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Edges, Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

class RobotErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[RobotCursor] ErrorBoundary caught:', error, info);
    this.props.onFallback?.('error-boundary');
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function safeNum(val, fallback = 0) {
  return Number.isFinite(val) ? val : fallback;
}

function createRealisticBoltTextures() {
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 128;
  roughCanvas.height = 128;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#888888';
  rctx.fillRect(0, 0, 128, 128);
  const dustGrad = rctx.createLinearGradient(0, 72, 0, 128);
  dustGrad.addColorStop(0, 'rgba(180,180,180,0)');
  dustGrad.addColorStop(1, 'rgba(225,225,225,0.48)');
  rctx.fillStyle = dustGrad;
  rctx.fillRect(0, 72, 128, 56);
  for (let i = 0; i < 120; i++) {
    const x = (i * 53) % 128;
    const y = (i * 89) % 128;
    rctx.fillStyle = i % 2 === 0 ? 'rgba(235,235,235,0.4)' : 'rgba(90,90,90,0.35)';
    rctx.fillRect(x, y, 2 + (i % 4), 1);
  }
  const wearRoughTex = new THREE.CanvasTexture(roughCanvas);

  const normCanvas = document.createElement('canvas');
  normCanvas.width = 128;
  normCanvas.height = 128;
  const nctx = normCanvas.getContext('2d');
  nctx.fillStyle = 'rgb(128,128,255)';
  nctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) {
    const x = (i * 61) % 128;
    const y = (i * 43) % 128;
    nctx.fillStyle = i % 2 === 0 ? 'rgb(142,128,255)' : 'rgb(114,138,255)';
    nctx.fillRect(x, y, 3, 1);
  }
  const wearNormalTex = new THREE.CanvasTexture(normCanvas);

  const treadCanvas = document.createElement('canvas');
  treadCanvas.width = 128;
  treadCanvas.height = 128;
  const tctx = treadCanvas.getContext('2d');
  tctx.fillStyle = 'rgb(128,128,255)';
  tctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    tctx.fillStyle = 'rgb(128,175,235)';
    tctx.fillRect(0, y, 128, 4);
    tctx.fillStyle = 'rgb(128,85,235)';
    tctx.fillRect(0, y + 4, 128, 3);
  }
  const treadNormalTex = new THREE.CanvasTexture(treadCanvas);
  treadNormalTex.wrapS = THREE.RepeatWrapping;
  treadNormalTex.wrapT = THREE.RepeatWrapping;
  treadNormalTex.repeat.set(1, 3);

  const serCanvas = document.createElement('canvas');
  serCanvas.width = 128;
  serCanvas.height = 64;
  const serCtx = serCanvas.getContext('2d');
  serCtx.fillStyle = '#1E293B';
  serCtx.fillRect(0, 0, 128, 64);
  serCtx.strokeStyle = '#94A3B8';
  serCtx.lineWidth = 3;
  serCtx.strokeRect(4, 4, 120, 56);
  serCtx.fillStyle = '#F8FAFC';
  serCtx.font = 'bold 34px monospace';
  serCtx.textAlign = 'center';
  serCtx.textBaseline = 'middle';
  serCtx.fillText('B-07', 64, 34);
  const serialTex = new THREE.CanvasTexture(serCanvas);
  serialTex.colorSpace = THREE.SRGBColorSpace;

  const strCanvas = document.createElement('canvas');
  strCanvas.width = 64;
  strCanvas.height = 64;
  const strCtx = strCanvas.getContext('2d');
  strCtx.fillStyle = '#F28C38';
  strCtx.fillRect(0, 0, 64, 64);
  strCtx.fillStyle = '#1E293B';
  for (let i = -64; i < 128; i += 16) {
    strCtx.beginPath();
    strCtx.moveTo(i, 0);
    strCtx.lineTo(i + 8, 0);
    strCtx.lineTo(i + 40, 64);
    strCtx.lineTo(i + 32, 64);
    strCtx.closePath();
    strCtx.fill();
  }
  const stripeTex = new THREE.CanvasTexture(strCanvas);
  stripeTex.colorSpace = THREE.SRGBColorSpace;

  const solCanvas = document.createElement('canvas');
  solCanvas.width = 64;
  solCanvas.height = 64;
  const solCtx = solCanvas.getContext('2d');
  solCtx.fillStyle = '#0F172A';
  solCtx.fillRect(0, 0, 64, 64);
  solCtx.strokeStyle = '#64748B';
  solCtx.lineWidth = 2;
  for (let i = 8; i < 64; i += 16) {
    solCtx.beginPath();
    solCtx.moveTo(i, 0);
    solCtx.lineTo(i, 64);
    solCtx.stroke();
    solCtx.beginPath();
    solCtx.moveTo(0, i);
    solCtx.lineTo(64, i);
    solCtx.stroke();
  }
  const solarTex = new THREE.CanvasTexture(solCanvas);
  solarTex.colorSpace = THREE.SRGBColorSpace;

  return { wearRoughTex, wearNormalTex, treadNormalTex, serialTex, stripeTex, solarTex };
}

function BoltModel({
  theme,
  useColour,
  realistic,
  invalidateTickRef,
  modeRef,
  velocityRef,
  clickAtMsRef,
}) {
  const isLight = theme === 'light';
  const rootRef = useRef(null);
  const headRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const leftLidTopRef = useRef(null);
  const leftLidBotRef = useRef(null);
  const rightLidTopRef = useRef(null);
  const rightLidBotRef = useRef(null);
  const leftPupilRef = useRef(null);
  const rightPupilRef = useRef(null);
  const leftLensMatRef = useRef(null);
  const rightLensMatRef = useRef(null);
  const ledMatRef = useRef(null);

  const yawRef = useRef(0.32);
  const leanRef = useRef(0);

  const { invalidate } = useThree();
  const textures = useMemo(() => createRealisticBoltTextures(), []);

  useEffect(() => {
    invalidateTickRef.current = invalidate;
  }, [invalidate, invalidateTickRef]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const geoms = useMemo(() => {
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.27, -0.08),
      new THREE.Vector3(-0.14, 0.34, -0.14),
      new THREE.Vector3(-0.09, 0.43, -0.1),
    ]);
    return {
      chestPlate: new THREE.BoxGeometry(0.48, 0.36, 0.03),
      orangeHatch: new THREE.BoxGeometry(0.36, 0.22, 0.025),
      seam: new THREE.BoxGeometry(0.61, 0.014, 0.47),
      serialPlate: new THREE.PlaneGeometry(0.16, 0.08),
      solar: new THREE.BoxGeometry(0.18, 0.14, 0.015),
      rivet: new THREE.CylinderGeometry(0.018, 0.018, 0.03, 8),
      led: new THREE.SphereGeometry(0.022, 8, 8),
      neck: new THREE.CylinderGeometry(0.042, 0.052, 0.2, 10),
      cable: new THREE.TubeGeometry(cableCurve, 10, 0.016, 6, false),
      headBar: new THREE.BoxGeometry(0.54, 0.095, 0.17),
      stalk: new THREE.CylinderGeometry(0.024, 0.024, 0.11, 8),
      eyeBarrel: new THREE.CylinderGeometry(0.115, 0.115, 0.18, 16),
      eyeRing: new THREE.TorusGeometry(0.115, 0.014, 6, 16),
      lens: new THREE.CircleGeometry(0.1, 14),
      pupil: new THREE.CircleGeometry(0.038, 10),
      highlight: new THREE.CircleGeometry(0.014, 8),
      eyelid: new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      antStem: new THREE.CylinderGeometry(0.01, 0.014, 0.22, 6),
      antBall: new THREE.SphereGeometry(0.034, 8, 8),
      shoulder: new THREE.SphereGeometry(0.048, 8, 8),
      upperArm: new THREE.BoxGeometry(0.072, 0.2, 0.072),
      piston: new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6),
      foreArm: new THREE.BoxGeometry(0.065, 0.16, 0.065),
      stripeBand: new THREE.BoxGeometry(0.074, 0.05, 0.074),
      clamp: new THREE.BoxGeometry(0.022, 0.075, 0.062),
      tread: new THREE.BoxGeometry(0.16, 0.15, 0.6),
      guard: new THREE.BoxGeometry(0.18, 0.048, 0.52),
      wheel: new THREE.CylinderGeometry(0.062, 0.062, 0.17, 10),
      strut: new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geoms).forEach((g) => g.dispose());
    };
  }, [geoms]);

  const palette = useMemo(() => {
    if (!useColour) {
      return isLight
        ? {
            body: '#6B6B6B',
            alu: '#A3A3A3',
            orange: '#D4D4D4',
            lens: '#F2F2F2',
            dark: '#1A1A1A',
            led: '#FFFFFF',
          }
        : {
            body: '#D4D4D4',
            alu: '#A3A3A3',
            orange: '#6B6B6B',
            lens: '#FFFFFF',
            dark: '#111111',
            led: '#FFFFFF',
          };
    }
    return {
      body: '#4FD1BE',
      alu: '#CBD5E1',
      orange: '#F28C38',
      lens: '#FEF3C7',
      dark: '#1A1A1A',
      led: '#A7F3D0',
    };
  }, [useColour, isLight]);

  useEffect(() => {
    let raf = 0;
    let lastTick = 0;
    const tick = (now) => {
      if (!document.hidden && now - lastTick >= 33) {
        lastTick = now;
        invalidate();
      }
      raf = window.requestAnimationFrame(tick);
    };
    const onVis = () => {
      if (!document.hidden) invalidate();
    };
    raf = window.requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [invalidate]);

  useFrame((state, rawDelta) => {
    if (!rootRef.current || !headRef.current) return;
    const delta = THREE.MathUtils.clamp(safeNum(rawDelta, 0.016), 0.001, 0.05);
    const nowMs = performance.now();
    const elapsed = safeNum(state.clock.elapsedTime, 0);
    const mode = modeRef.current || 'default';

    const vx = THREE.MathUtils.clamp(safeNum(velocityRef.current?.x, 0), -120, 120);
    const vy = THREE.MathUtils.clamp(safeNum(velocityRef.current?.y, 0), -120, 120);
    const speed = Math.hypot(vx, vy);
    const moving = speed > 0.35;

    // Follow: face travel direction + gentle lean
    if (moving && mode !== 'open' && mode !== 'rotate') {
      const targetYaw = THREE.MathUtils.clamp(vx * 0.06, -0.78, 0.78);
      yawRef.current = THREE.MathUtils.lerp(yawRef.current, targetYaw, Math.min(1, delta * 9));
    } else if (mode === 'open' || mode === 'rotate') {
      yawRef.current = THREE.MathUtils.lerp(yawRef.current, 0.16, Math.min(1, delta * 8));
    }

    const targetLean =
      mode === 'open' ? 0.12 : moving ? THREE.MathUtils.clamp(speed * 0.01, 0, 0.2) : 0;
    leanRef.current = THREE.MathUtils.lerp(leanRef.current, targetLean, Math.min(1, delta * 9));

    if (moving) {
      treadTex.offset.y = (treadTex.offset.y + delta * Math.min(speed * 0.18, 2.5)) % 1;
    }

    // Click hop (0.2s)
    const sinceClick = (nowMs - safeNum(clickAtMsRef.current, -10000)) / 1000;
    const clicking = sinceClick >= 0 && sinceClick < 0.2;
    const hopOffset = clicking ? Math.sin((sinceClick / 0.2) * Math.PI) * 0.24 : 0;

    rootRef.current.rotation.y = safeNum(yawRef.current, 0.32);
    rootRef.current.rotation.x = safeNum(leanRef.current, 0);
    rootRef.current.position.y = safeNum(-0.04 + hopOffset, -0.04);

    // Subtle pointer tracking on pupils
    const px = THREE.MathUtils.clamp(vx * 0.004, -0.032, 0.032);
    const py = THREE.MathUtils.clamp(-vy * 0.004, -0.032, 0.032);
    if (leftPupilRef.current && rightPupilRef.current) {
      leftPupilRef.current.position.set(px, py, 0.096);
      rightPupilRef.current.position.set(px, py, 0.096);
    }

    // Blink every 3.8s
    const blinkCycle = elapsed % 3.8;
    const isBlinking = blinkCycle > 3.65;
    const lidClose = isBlinking ? 0.95 : 0.08;
    const topRot = -Math.PI * 0.5 + lidClose * 0.95;
    const botRot = Math.PI * 0.5 - lidClose * 0.7;
    if (leftLidTopRef.current && rightLidTopRef.current && leftLidBotRef.current && rightLidBotRef.current) {
      leftLidTopRef.current.rotation.x = THREE.MathUtils.lerp(leftLidTopRef.current.rotation.x, topRot, delta * 14);
      rightLidTopRef.current.rotation.x = THREE.MathUtils.lerp(rightLidTopRef.current.rotation.x, topRot, delta * 14);
      leftLidBotRef.current.rotation.x = THREE.MathUtils.lerp(leftLidBotRef.current.rotation.x, botRot, delta * 14);
      rightLidBotRef.current.rotation.x = THREE.MathUtils.lerp(rightLidBotRef.current.rotation.x, botRot, delta * 14);
    }

    if (leftLensMatRef.current && rightLensMatRef.current) {
      const flash = clicking ? 0.7 : 0.08;
      leftLensMatRef.current.emissiveIntensity = flash;
      rightLensMatRef.current.emissiveIntensity = flash;
    }

    if (ledMatRef.current) {
      ledMatRef.current.emissiveIntensity = Math.sin(elapsed * 4.2) > 0 ? 1.1 : 0.2;
    }

    // Arms: slight cheer on click, point on open
    if (rightArmRef.current && leftArmRef.current) {
      const targetRX = clicking ? -2.3 : mode === 'open' ? -1.2 : 0;
      const targetLX = clicking ? -2.3 : 0;
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetRX, delta * 12);
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, targetLX, delta * 12);
    }
  });

  const outlineEdge = isLight ? <Edges threshold={24} color="#1E293B" /> : null;

  return (
    <group ref={rootRef} position={[0, -0.04, 0]} scale={0.94}>
      <RoundedBox args={[0.58, 0.52, 0.44]} radius={0.065} smoothness={2}>
        {realistic ? (
          <meshPhysicalMaterial
            color={palette.body}
            roughness={0.4}
            metalness={0.5}
            clearcoat={0.45}
            clearcoatRoughness={0.25}
            roughnessMap={textures.wearRoughTex}
            normalMap={textures.wearNormalTex}
            normalScale={new THREE.Vector2(0.25, 0.25)}
          />
        ) : (
          <meshStandardMaterial color={palette.body} roughness={0.38} metalness={0.3} />
        )}
        {outlineEdge}
      </RoundedBox>

      <mesh geometry={geoms.chestPlate} position={[0, 0.02, 0.215]}>
        <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh geometry={geoms.seam} position={[0, -0.1, 0]}>
        <meshStandardMaterial color={palette.dark} roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh geometry={geoms.orangeHatch} position={[0, 0.03, 0.232]}>
        <meshStandardMaterial color={palette.orange} roughness={0.6} metalness={0.15} />
        {outlineEdge}
      </mesh>
      <mesh geometry={geoms.solar} position={[0.08, 0.06, 0.246]}>
        <meshStandardMaterial map={textures.solarTex} roughness={0.25} metalness={0.5} />
      </mesh>
      <mesh geometry={geoms.serialPlate} position={[-0.09, -0.02, 0.247]}>
        <meshBasicMaterial map={textures.serialTex} />
      </mesh>
      <mesh geometry={geoms.led} position={[-0.13, 0.1, 0.248]}>
        <meshStandardMaterial
          ref={ledMatRef}
          color={palette.led}
          emissive={palette.led}
          emissiveIntensity={1}
          roughness={0.2}
        />
      </mesh>
      {[
        [-0.15, -0.06],
        [0.15, -0.06],
        [-0.15, 0.11],
        [0.15, 0.11],
      ].map(([rx, ry], i) => (
        <mesh key={i} geometry={geoms.rivet} position={[rx, ry, 0.235]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color={palette.alu} roughness={0.28} metalness={0.9} />
        </mesh>
      ))}

      <mesh geometry={geoms.neck} position={[0, 0.35, 0]}>
        <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh geometry={geoms.cable}>
        <meshStandardMaterial color={palette.dark} roughness={0.75} metalness={0.15} />
      </mesh>

      <group ref={headRef} position={[0, 0.46, 0]}>
        <mesh geometry={geoms.headBar}>
          <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.9} />
          {outlineEdge}
        </mesh>

        <group position={[0.19, 0.05, -0.02]}>
          <mesh geometry={geoms.antStem} position={[0, 0.11, 0]}>
            <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.85} />
          </mesh>
          <mesh geometry={geoms.antBall} position={[0, 0.23, 0]}>
            <meshStandardMaterial color={palette.orange} roughness={0.45} metalness={0.25} />
          </mesh>
        </group>

        {[-0.175, 0.175].map((ex, idx) => (
          <group key={idx} position={[ex, 0.035, 0.08]}>
            <mesh geometry={geoms.stalk} position={[0, -0.015, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={palette.orange} roughness={0.55} metalness={0.2} />
            </mesh>
            <mesh geometry={geoms.eyeBarrel} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={palette.body} roughness={0.4} metalness={0.5} />
              {outlineEdge}
            </mesh>
            <mesh geometry={geoms.eyeRing} position={[0, 0, 0.091]}>
              <meshStandardMaterial color={palette.alu} roughness={0.25} metalness={0.9} />
            </mesh>
            <mesh geometry={geoms.lens} position={[0, 0, 0.092]}>
              {realistic ? (
                <meshPhysicalMaterial
                  ref={idx === 0 ? leftLensMatRef : rightLensMatRef}
                  color={palette.lens}
                  emissive="#FFFFFF"
                  emissiveIntensity={0.08}
                  roughness={0.05}
                  metalness={0.1}
                  clearcoat={1}
                  clearcoatRoughness={0.05}
                  reflectivity={0.95}
                />
              ) : (
                <meshStandardMaterial
                  ref={idx === 0 ? leftLensMatRef : rightLensMatRef}
                  color={palette.lens}
                  emissive="#FFFFFF"
                  emissiveIntensity={0.12}
                  roughness={0.2}
                />
              )}
            </mesh>
            <mesh
              ref={idx === 0 ? leftPupilRef : rightPupilRef}
              geometry={geoms.pupil}
              position={[0, 0, 0.096]}
            >
              <meshBasicMaterial color={palette.dark} />
            </mesh>
            <mesh geometry={geoms.highlight} position={[0.022, 0.022, 0.098]}>
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
            <mesh
              ref={idx === 0 ? leftLidTopRef : rightLidTopRef}
              geometry={geoms.eyelid}
              position={[0, 0, 0.02]}
              rotation={[-Math.PI * 0.45, 0, 0]}
            >
              <meshStandardMaterial color={palette.alu} roughness={0.35} metalness={0.7} />
            </mesh>
            <mesh
              ref={idx === 0 ? leftLidBotRef : rightLidBotRef}
              geometry={geoms.eyelid}
              position={[0, 0, 0.02]}
              rotation={[Math.PI * 0.45, 0, Math.PI]}
            >
              <meshStandardMaterial color={palette.alu} roughness={0.35} metalness={0.7} />
            </mesh>
          </group>
        ))}
      </group>

      <group ref={leftArmRef} position={[-0.34, 0.11, 0]}>
        <mesh geometry={geoms.shoulder}>
          <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.9} />
        </mesh>
        <mesh geometry={geoms.upperArm} position={[0, -0.1, 0]}>
          <meshStandardMaterial color={palette.orange} roughness={0.55} metalness={0.2} />
          {outlineEdge}
        </mesh>
        <mesh geometry={geoms.stripeBand} position={[0, -0.13, 0]}>
          <meshStandardMaterial map={textures.stripeTex} roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh geometry={geoms.piston} position={[0.035, -0.14, -0.03]} rotation={[0.25, 0, 0]}>
          <meshStandardMaterial color={palette.alu} roughness={0.2} metalness={0.95} />
        </mesh>
        <mesh geometry={geoms.foreArm} position={[0, -0.25, 0.035]} rotation={[-0.35, 0, 0]}>
          <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.85} />
        </mesh>
        <mesh geometry={geoms.clamp} position={[-0.024, -0.34, 0.075]}>
          <meshStandardMaterial color={palette.dark} roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh geometry={geoms.clamp} position={[0.024, -0.34, 0.075]}>
          <meshStandardMaterial color={palette.dark} roughness={0.45} metalness={0.5} />
        </mesh>
      </group>

      <group ref={rightArmRef} position={[0.34, 0.11, 0]}>
        <mesh geometry={geoms.shoulder}>
          <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.9} />
        </mesh>
        <mesh geometry={geoms.upperArm} position={[0, -0.1, 0]}>
          <meshStandardMaterial color={palette.orange} roughness={0.55} metalness={0.2} />
          {outlineEdge}
        </mesh>
        <mesh geometry={geoms.stripeBand} position={[0, -0.13, 0]}>
          <meshStandardMaterial map={textures.stripeTex} roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh geometry={geoms.piston} position={[-0.035, -0.14, -0.03]} rotation={[0.25, 0, 0]}>
          <meshStandardMaterial color={palette.alu} roughness={0.2} metalness={0.95} />
        </mesh>
        <mesh geometry={geoms.foreArm} position={[0, -0.25, 0.035]} rotation={[-0.35, 0, 0]}>
          <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.85} />
        </mesh>
        <mesh geometry={geoms.clamp} position={[-0.024, -0.34, 0.075]}>
          <meshStandardMaterial color={palette.dark} roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh geometry={geoms.clamp} position={[0.024, -0.34, 0.075]}>
          <meshStandardMaterial color={palette.dark} roughness={0.45} metalness={0.5} />
        </mesh>
      </group>

      {[-0.22, 0.22].map((tx, idx) => (
        <group key={idx} position={[tx, -0.34, 0]}>
          <mesh geometry={geoms.strut} position={[0, 0.09, 0]}>
            <meshStandardMaterial color={palette.alu} roughness={0.3} metalness={0.9} />
          </mesh>
          <mesh geometry={geoms.tread}>
            <meshStandardMaterial
              color={palette.dark}
              roughness={0.9}
              metalness={0.05}
              normalMap={textures.treadNormalTex}
              normalScale={new THREE.Vector2(0.8, 0.8)}
            />
            {outlineEdge}
          </mesh>
          <mesh geometry={geoms.guard} position={[0, 0.075, 0]}>
            <meshStandardMaterial color={palette.orange} roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh geometry={geoms.wheel} position={[0, 0, 0.23]} rotation={[0, 0, Math.PI / 2]}>
            <meshStandardMaterial color={palette.alu} roughness={0.35} metalness={0.8} />
          </mesh>
          <mesh geometry={geoms.wheel} position={[0, 0, -0.23]} rotation={[0, 0, Math.PI / 2]}>
            <meshStandardMaterial color={palette.alu} roughness={0.35} metalness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function RobotCursor({
  size = 120,
  theme = 'dark',
  useColour = true,
  realistic = true,
  debugMode = false,
  isMovingRecently = true,
  remountSignal = 0,
  invalidateTickRef,
  modeRef,
  velocityRef,
  clickAtMsRef,
  onFallback,
}) {
  const [canvasKey, setCanvasKey] = useState(0);

  useEffect(() => {
    if (remountSignal > 0) setCanvasKey((k) => k + 1);
  }, [remountSignal]);

  return (
    <RobotErrorBoundary onFallback={(reason) => onFallback?.(reason)}>
      <div
        className="pointer-events-none h-full w-full select-none"
        style={{ width: size, height: size, pointerEvents: 'none' }}
      >
        <Canvas
          key={canvasKey}
          dpr={[1, 1.25]}
          frameloop={isMovingRecently ? 'always' : 'demand'}
          camera={{ position: [0, 0.3, 2.35], fov: 32 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          style={{ background: 'transparent', pointerEvents: 'none' }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            const dom = gl.domElement;
            dom.style.pointerEvents = 'none';
            if (dom.parentElement) dom.parentElement.style.pointerEvents = 'none';
            const onLost = (ev) => {
              ev.preventDefault();
              if (debugMode) console.info('[CursorDebug] webglcontextlost — waiting/remounting.');
            };
            const onRestored = () => {
              if (debugMode) console.info('[CursorDebug] webglcontextrestored — remounting Bolt.');
              setCanvasKey((k) => k + 1);
            };
            dom.addEventListener('webglcontextlost', onLost, false);
            dom.addEventListener('webglcontextrestored', onRestored, false);
          }}
        >
          <Environment resolution={64} frames={1}>
            <Lightformer
              form="rect"
              intensity={2.2}
              color="#FFF7ED"
              position={[4, 4, 4]}
              scale={[5, 4, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#E0F2FE"
              position={[-4, 2, -4]}
              scale={[6, 3, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#FFFFFF"
              position={[0, 5, 0]}
              scale={[8, 4, 1]}
              target={[0, 0, 0]}
            />
          </Environment>

          <ambientLight intensity={theme === 'light' ? 0.65 : 0.45} color="#FFFFFF" />
          <directionalLight position={[3, 4, 4]} intensity={1.35} color="#FFF7ED" />
          <directionalLight position={[-3.5, 2, -3]} intensity={0.95} color="#BAE6FD" />

          <BoltModel
            theme={theme}
            useColour={useColour}
            realistic={realistic}
            invalidateTickRef={invalidateTickRef}
            modeRef={modeRef}
            velocityRef={velocityRef}
            clickAtMsRef={clickAtMsRef}
          />
        </Canvas>
      </div>
    </RobotErrorBoundary>
  );
}
