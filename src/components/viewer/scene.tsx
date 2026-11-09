"use client";

import { OrbitControls, OrthographicCamera, PerspectiveCamera } from "@react-three/drei";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { floorMaterial, wallMaterial } from "@/lib/materials";
import { boundsOf, resolveWalls } from "@/lib/plan/geometry";
import { detectRooms } from "@/lib/plan/rooms";
import type { Plan, Vec2 } from "@/lib/plan/types";
import { Furniture, SelectionBox } from "./furniture";
import { buildFloorGeometry, buildOpeningGeometry, buildWallGeometry } from "./geometry";
import { materialTexture } from "./textures";
import { WalkControls, type WalkInput } from "./walk-controls";

export type CameraMode = "orbit" | "top" | "walk";
export type Quality = "high" | "low";

export type ViewerApi = {
  /** Renders the scene from straight above and returns a PNG data URL. */
  exportTopDown: (maxSize?: number) => string;
  /** Converts a client (screen) position to a point on the floor, in plan coordinates. */
  floorPointAt: (clientX: number, clientY: number) => Vec2 | null;
};

export type SceneProps = {
  plan: Plan;
  mode: CameraMode;
  quality: Quality;
  selectedItemId: string | null;
  dragBlocked: boolean;
  walkInput: React.RefObject<WalkInput>;
  onReady?: (api: ViewerApi) => void;
  /** Return true when the press starts a drag, so camera controls pause until release. */
  onItemPointerDown?: (id: string, event: ThreeEvent<PointerEvent>) => boolean;
  onBackgroundClick?: () => void;
};

export type SceneBounds = { center: Vec2; size: Vec2; radius: number };

function sceneBounds(plan: Plan): SceneBounds {
  const b = boundsOf([...resolveWalls(plan).flatMap((w) => [w.start, w.end]), ...plan.items.map((i) => ({ x: i.x, y: i.y }))]) ?? {
    minX: 0,
    minY: 0,
    maxX: 6,
    maxY: 5,
  };
  const size = { x: Math.max(b.maxX - b.minX, 2), y: Math.max(b.maxY - b.minY, 2) };
  return {
    center: { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 },
    size,
    radius: Math.hypot(size.x, size.y) / 2,
  };
}

function Walls({ plan, quality }: { plan: Plan; quality: Quality }) {
  const geometry = useMemo(() => buildWallGeometry(plan), [plan]);
  const openings = useMemo(() => buildOpeningGeometry(plan), [plan]);
  const def = wallMaterial(plan.wallMaterial);
  const map = useMemo(() => (quality === "high" ? materialTexture(def, 512) : null), [def, quality]);
  const shadows = quality === "high";
  return (
    <group>
      {geometry ? (
        <mesh geometry={geometry} castShadow={shadows} receiveShadow={shadows}>
          <meshStandardMaterial color={map ? "#ffffff" : def.color} map={map} roughness={def.roughness} />
        </mesh>
      ) : null}
      {openings.frames ? (
        <mesh geometry={openings.frames} castShadow={shadows}>
          <meshStandardMaterial color="#f4f3ef" roughness={0.5} />
        </mesh>
      ) : null}
      {openings.doors ? (
        <mesh geometry={openings.doors} castShadow={shadows}>
          <meshStandardMaterial color="#b88c5e" roughness={0.6} />
        </mesh>
      ) : null}
      {openings.glass ? (
        <mesh geometry={openings.glass}>
          <meshStandardMaterial color="#bcd8e6" transparent opacity={0.3} roughness={0.05} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
}

function Floors({ plan, quality }: { plan: Plan; quality: Quality }) {
  const rooms = useMemo(() => detectRooms(plan), [plan]);
  const def = floorMaterial(plan.floorMaterial);
  const map = useMemo(() => (quality === "high" ? materialTexture(def, 1024) : materialTexture(def, 256)), [def, quality]);
  const geometries = useMemo(() => rooms.map((room) => ({ key: room.key, geometry: buildFloorGeometry(room) })), [rooms]);
  return geometries.map(({ key, geometry }) => (
    <mesh key={key} geometry={geometry} receiveShadow={quality === "high"} position-y={0.002}>
      <meshStandardMaterial map={map} roughness={def.roughness} />
    </mesh>
  ));
}

/** Image-based lighting from a procedural room, so metals and gloss read well without HDR files. */
function Environment() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      texture.dispose();
      pmrem.dispose();
    };
  }, [get]);
  return null;
}

function Lights({ bounds, shadows }: { bounds: SceneBounds; shadows: boolean }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const { center, radius } = bounds;
  useEffect(() => {
    target.position.set(center.x, 0, center.y);
    target.updateMatrixWorld();
    const shadowCamera = light.current?.shadow.camera;
    if (shadowCamera) {
      const extent = radius + 2;
      Object.assign(shadowCamera, { left: -extent, right: extent, top: extent, bottom: -extent, far: radius * 4 + 30 });
      shadowCamera.updateProjectionMatrix();
    }
  }, [center.x, center.y, radius, target]);
  return (
    <>
      <hemisphereLight args={["#ffffff", "#b9b3a8", 1.1]} />
      <primitive object={target} />
      <directionalLight
        ref={light}
        position={[center.x + radius, radius * 1.5 + 8, center.y + radius * 0.6]}
        intensity={1.6}
        target={target}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
    </>
  );
}

function Cameras({ mode, bounds }: { mode: CameraMode; bounds: SceneBounds }) {
  const size = useThree((s) => s.size);
  const { center, radius } = bounds;
  const target = useMemo(() => new THREE.Vector3(center.x, 0, center.y), [center.x, center.y]);
  const topZoom = Math.min(size.width / (bounds.size.x + 2), size.height / (bounds.size.y + 2));

  if (mode === "top") {
    return (
      <>
        <OrthographicCamera
          makeDefault
          position={[center.x, 40, center.y]}
          up={[0, 0, -1]}
          zoom={topZoom}
          near={0.1}
          far={100}
          onUpdate={(camera) => {
            camera.layers.enableAll();
            camera.lookAt(target);
          }}
        />
        <OrbitControls makeDefault enableRotate={false} screenSpacePanning target={target} />
      </>
    );
  }
  if (mode === "orbit") {
    // Back off far enough for the whole plan to fit, accounting for narrow panes.
    const aspect = size.width / Math.max(size.height, 1);
    const distance = (radius * 1.15) / Math.sin((45 * Math.PI) / 360) / Math.min(1, aspect);
    const direction = new THREE.Vector3(0.45, 0.8, 0.85).normalize().multiplyScalar(distance);
    return (
      <>
        <PerspectiveCamera
          makeDefault
          fov={45}
          near={0.05}
          far={500}
          position={[center.x + direction.x, direction.y, center.y + direction.z]}
          onUpdate={(camera) => camera.layers.enableAll()}
        />
        <OrbitControls
          makeDefault
          target={target}
          maxPolarAngle={Math.PI / 2 - 0.05}
          minDistance={1}
          maxDistance={distance * 3 + 20}
          enableDamping={false}
        />
      </>
    );
  }
  return <PerspectiveCamera makeDefault fov={70} near={0.05} far={200} onUpdate={(camera) => camera.layers.enableAll()} />;
}

/** Registers imperative helpers (PNG export, screen → floor picking) with the parent. */
function ViewerBridge({ plan, onReady }: { plan: Plan; onReady?: (api: ViewerApi) => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const planRef = useRef(plan);
  useEffect(() => {
    planRef.current = plan;
  }, [plan]);

  useEffect(() => {
    if (!onReady) return;
    const raycaster = new THREE.Raycaster();
    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    onReady({
      exportTopDown: (maxSize = 2048) => {
        const { center, size } = sceneBounds(planRef.current);
        const w = size.x + 1;
        const h = size.y + 1;
        const scale = maxSize / Math.max(w, h);
        const width = Math.round(w * scale);
        const height = Math.round(h * scale);
        const top = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 100);
        top.position.set(center.x, 50, center.y);
        top.up.set(0, 0, -1);
        top.lookAt(center.x, 0, center.y);
        const previousSize = gl.getSize(new THREE.Vector2());
        const previousRatio = gl.getPixelRatio();
        gl.setPixelRatio(1);
        gl.setSize(width, height, false);
        gl.render(scene, top);
        const url = gl.domElement.toDataURL("image/png");
        gl.setPixelRatio(previousRatio);
        gl.setSize(previousSize.x, previousSize.y, false);
        invalidate();
        return url;
      },
      floorPointAt: (clientX, clientY) => {
        const rect = gl.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.ray.intersectPlane(floor, new THREE.Vector3());
        return hit ? { x: hit.x, y: hit.z } : null;
      },
    });
  }, [gl, scene, camera, invalidate, onReady]);
  return null;
}

function SceneContent(props: SceneProps) {
  const { plan, mode, quality, selectedItemId, dragBlocked, walkInput, onReady, onItemPointerDown } = props;
  const get = useThree((s) => s.get);
  const high = quality === "high";
  // Camera framing follows the walls, not every furniture move.
  const wallsKey = plan.vertices.map((v) => `${v.x.toFixed(2)},${v.y.toFixed(2)}`).join(";");
  const hasContent = plan.vertices.length > 0 || plan.items.length > 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bounds = useMemo(() => sceneBounds(plan), [wallsKey, hasContent]);
  const walkStart = useMemo(() => {
    const biggest = detectRooms(plan).sort((a, b) => b.area - a.area)[0];
    return biggest ? biggest.centroid : bounds.center;
    // Only re-pick the starting spot when entering walk mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  const selected = selectedItemId ? plan.items.find((i) => i.id === selectedItemId) : undefined;

  const handleItemPointerDown = (id: string, event: ThreeEvent<PointerEvent>) => {
    const controls = get().controls as unknown as { enabled: boolean } | null;
    if (!onItemPointerDown?.(id, event) || !controls) return;
    controls.enabled = false;
    window.addEventListener("pointerup", () => (controls.enabled = true), { once: true });
  };

  return (
    <>
      <color attach="background" args={["#ebeae6"]} />
      <Cameras mode={mode} bounds={bounds} />
      {mode === "walk" ? <WalkControls plan={plan} start={walkStart} input={walkInput} /> : null}
      <Lights bounds={bounds} shadows={high} />
      {high ? <Environment /> : null}
      <mesh rotation-x={-Math.PI / 2} position={[bounds.center.x, -0.01, bounds.center.y]} receiveShadow={high}>
        <planeGeometry args={[bounds.radius * 8 + 40, bounds.radius * 8 + 40]} />
        <meshStandardMaterial color="#dcdad4" roughness={1} />
      </mesh>
      <Floors plan={plan} quality={quality} />
      <Walls plan={plan} quality={quality} />
      <Furniture items={plan.items} shadows={high} onItemPointerDown={handleItemPointerDown} />
      {selected ? <SelectionBox item={selected} blocked={dragBlocked} /> : null}
      <ViewerBridge plan={plan} onReady={onReady} />
    </>
  );
}

export default function Scene(props: SceneProps) {
  const high = props.quality === "high";
  return (
    <Canvas
      // Remounting on quality change lets antialiasing and shadow maps switch cleanly.
      key={props.quality}
      shadows={high ? "percentage" : false}
      dpr={high ? [1, 2] : 1}
      gl={{ antialias: high, powerPreference: high ? "high-performance" : "low-power" }}
      frameloop={props.mode === "walk" ? "always" : "demand"}
      onPointerMissed={(event) => event.type === "click" && props.onBackgroundClick?.()}
      data-testid="viewer-canvas"
    >
      <SceneContent {...props} />
    </Canvas>
  );
}
