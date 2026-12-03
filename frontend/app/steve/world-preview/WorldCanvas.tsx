"use client";

import { Suspense, useEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createPortal } from "react-dom";
import * as THREE from "three";
import StevePlacement from "./StevePlacement";
import WorldWalkController from "./WorldWalkController";
import FollowCameraOcclusion from "./FollowCameraOcclusion";
import PortfolioChestRow from "./PortfolioChestRow";
import type { ChestId, ChestPlacement } from "./chestRegistry";
import {
  Bounds,
  Center,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";

import { ACTIVE_WORLD } from "./worldConfig";
import { DEFAULT_SPAWN } from "./worldSpawn";

const WORLD_URL = ACTIVE_WORLD.modelUrl;

export type SurfaceSample = {
  world: [number, number, number];
  // Optional inspector information is absent for a configured fixed spawn.
  source?: [number, number, number];
  mesh?: string;
};

// Confirmed material names from the exported GLB.
// Keep glass, doors, and other materials unchanged.
const CUTOUT_MATERIAL_NAMES = new Set([
  "acacia_leaves",
  "bamboo_large_leaves",
  "bamboo_small_leaves",
  "bamboo_stalk",
  "cherry_leaves",
  "cherry_sapling",
  "cornflower",
  "crimson_fungus",
  "dandelion",
  "lilac_bottom",
  "lilac_top",
  "oak_leaves",
  "pink_tulip",
  "short_grass",
  "tall_grass_bottom",
  "tall_grass_top",
  "vine",
]);

type CameraMode = "world" | "steve" | "follow";

// TASK 19.1: mouse look. Yaw describes the camera's offset BEHIND Steve.
export type CameraLook = { yaw: number; pitch: number; initialized: boolean };


function PreviewCamera({
  mode,
  selected,
  playerRef,
  cameraLook,
}: {
  mode: CameraMode;
  selected: SurfaceSample | null;
  playerRef: RefObject<THREE.Group | null>;
  cameraLook: RefObject<CameraLook>;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);

  const savedWorldView = useRef<{
    position: THREE.Vector3;
    target: THREE.Vector3;
    near: number | null;
    far: number | null;
  } | null>(null);

  const wasFocused = useRef(false);
  const followTarget = useMemo(() => new THREE.Vector3(), []);
  const followGoal = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (mode !== "follow") cameraLook.current.initialized = false;

    if (mode === "follow" && selected) {
      if (!cameraLook.current.initialized) {
        cameraLook.current.yaw = DEFAULT_SPAWN.cameraYaw;
        cameraLook.current.pitch = DEFAULT_SPAWN.cameraPitch;
        cameraLook.current.initialized = true;
      }
      if (!wasFocused.current) {
        savedWorldView.current = {
          position: camera.position.clone(),
          target: controls.target.clone(),
          near: camera instanceof THREE.PerspectiveCamera
            ? camera.near
            : null,
          far: camera instanceof THREE.PerspectiveCamera
            ? camera.far
            : null,
        };
      }

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.near = 0.05;
        camera.updateProjectionMatrix();
      }

      wasFocused.current = true;
      return;
    }

    if (mode === "steve" && selected) {
      if (!wasFocused.current) {
        savedWorldView.current = {
          position: camera.position.clone(),
          target: controls.target.clone(),
          near: camera instanceof THREE.PerspectiveCamera
            ? camera.near
            : null,
          far: camera instanceof THREE.PerspectiveCamera
            ? camera.far
            : null,
        };
      }

      // Focus on Steve's current position, even after walking.
      const focus = playerRef.current
        ? playerRef.current.getWorldPosition(new THREE.Vector3())
        : new THREE.Vector3(...selected.world);

      focus.y += 1.05;

      // Retain the current viewing direction while
      // moving the camera target from the world to Steve.
      const direction = camera.position
        .clone()
        .sub(controls.target);

      if (direction.lengthSq() < 0.001) {
        direction.set(1, 0.4, 1);
      }

      direction.normalize();

      camera.position
        .copy(focus)
        .addScaledVector(direction, 4.2);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.near = 0.05;
        camera.updateProjectionMatrix();
      }

      controls.target.copy(focus);
      controls.update();
      wasFocused.current = true;
      return;
    }

    // Return to the world camera saved before focusing.
    if (wasFocused.current && savedWorldView.current) {
      const saved = savedWorldView.current;

      camera.position.copy(saved.position);
      controls.target.copy(saved.target);

      if (
        camera instanceof THREE.PerspectiveCamera &&
        saved.near !== null &&
        saved.far !== null
      ) {
        camera.near = saved.near;
        camera.far = saved.far;
        camera.updateProjectionMatrix();
      }

      controls.update();
    }

    wasFocused.current = false;
  }, [camera, mode, selected, playerRef, cameraLook]);

  useFrame((_, elapsed) => {
    if (mode !== "follow" || !playerRef.current) return;

    const delta = Math.min(elapsed, 0.05);

    playerRef.current.getWorldPosition(followTarget);
    followTarget.y += 1.0;

    // Mouse-controlled third-person orbit, preserving the old follow distance.
    const yaw = cameraLook.current.yaw;
    const pitch = cameraLook.current.pitch;
    const distance = 3.3;

    const horizontal = Math.cos(pitch) * distance;

    followGoal.set(
      followTarget.x + Math.sin(yaw) * horizontal,
      followTarget.y + Math.sin(pitch) * distance,
      followTarget.z + Math.cos(yaw) * horizontal
    );

    camera.position.lerp(
      followGoal,
      1 - Math.exp(-7 * delta)
    );

    // OrbitControls is disabled in Follow mode, but
    // keep its target synchronized for mode switching.
    if (controlsRef.current) {
      controlsRef.current.target.copy(followTarget);
    }

    camera.lookAt(followTarget);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={mode !== "follow"}
      enableDamping
      enablePan
      enableZoom
      minDistance={mode === "steve" ? 1.2 : 2}
      maxDistance={mode === "steve" ? 16 : 500}
    />
  );
}

function WorldModel({
  onReady,
  orientation,
  terrainRef,
}: {
  onReady: () => void;
  orientation: "source" | "upright";
  terrainRef: RefObject<THREE.Group | null>;
}) {
  const { scene } = useGLTF(WORLD_URL);

  // An independent instance prevents the cached GLB
  // from accumulating transforms between preview visits.
  const instance = useMemo(() => {
    // Clone the scene to avoid modifying the cached GLB.
    const copy = scene.clone(true);

    copy.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const fixMaterial = (
        material: THREE.Material
      ): THREE.Material => {
        if (
          !CUTOUT_MATERIAL_NAMES.has(material.name) ||
          !(material instanceof THREE.MeshStandardMaterial)
        ) {
          return material;
        }

        // Preserve the original material and texture,
        // but use alpha cutout instead of alpha blending.
        const fixed = material.clone();

        fixed.alphaTest = 0.5;
        fixed.transparent = false;
        fixed.depthWrite = true;
        fixed.needsUpdate = true;

        return fixed;
      };

      object.material = Array.isArray(object.material)
        ? object.material.map(fixMaterial)
        : fixMaterial(object.material);
    });

    return copy;
  }, [scene]);

  useEffect(() => {
    onReady();
  }, [onReady]);

  return (
    <Center>
      <group
        ref={terrainRef}
        rotation={
          orientation === "upright"
            ? [Math.PI / 2, 0, 0]
            : [0, 0, 0]
        }
      >
        <primitive object={instance} />
      </group>
    </Center>
  );
}

// Task 19.4: the same Steve object renders over the webpage during entry and
// inside the world after landing. There is no second Canvas or duplicate GLB.
type EntrancePhase = "approach" | "jump" | "inside";
type PlayerMotion = { moving: boolean; sprinting: boolean; airborne: boolean; verticalSpeed: number };
const INTRO_DISTANCE = 4.2; // Intro page-camera anchor; never the landing requirement.
const WALK_SECONDS = 2.35; // About four to five visible steps at normal gait.
const PAGE_START_DEPTH = 2.35;
const PAGE_EDGE_DEPTH = 4.20; // Perspective, not a GLB scale change.
// Deliberately *not* the original fixed spawn: this is a nearby, provisional
// grassy landing for evaluating the visual transition. worldSpawn.ts is intact.
const EXPERIMENTAL_LANDING_LOCAL = new THREE.Vector3(-0.45, 0, 0.12);
const JUMP_TRAVEL_SECONDS = 1.06;
const JUMP_SETTLE_SECONDS = 0.16; // Let the camera and landing pose settle before the handoff.
const JUMP_SECONDS = JUMP_TRAVEL_SECONDS + JUMP_SETTLE_SECONDS;
function easeInOut(value: number) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function SharedSteveEntrance({ phase, advancing, playerRef, actorRef, motion,
  progress, walkProgress, onBoundary, onLand }: {
  phase: EntrancePhase;
  advancing: boolean;
  playerRef: RefObject<THREE.Group | null>;
  actorRef: RefObject<THREE.Group | null>;
  motion: PlayerMotion;
  progress: { current: number };
  walkProgress: { current: number };
  onBoundary: () => void;
  onLand: () => void;
}) {
  const turn = useRef(0);
  const walk = useRef(0);
  const jumpTime = useRef(0);
  const boundaryNotified = useRef(false);
  const landed = useRef(false);
  const transferred = useRef(false);
  const landingWorld = useMemo(() => new THREE.Vector3(), []);

  // Choreography only. The renderer places the SAME actor along the
  // viewport-relative trajectory, then blends into the world camera.
  useFrame((_, elapsed) => {
    const dt = THREE.MathUtils.clamp(elapsed, 0, 0.05);
    const actor = actorRef.current;
    if (!actor) return;

    if (phase === "approach" && advancing && walk.current < 1) {
      turn.current = Math.min(0.34, turn.current + dt);
      if (turn.current >= 0.34) {
        walk.current = Math.min(1, walk.current + dt / WALK_SECONDS);
      }
    }
    walkProgress.current = easeInOut(walk.current);
    if (walk.current >= 1 && !boundaryNotified.current) {
      boundaryNotified.current = true;
      onBoundary();
    }
    if (phase === "jump") {
      jumpTime.current = Math.min(JUMP_SECONDS, jumpTime.current + dt);
    }

    if (phase === "inside") {
      progress.current = 1;
      if (!transferred.current && playerRef.current) {
        // Transfer the actor's current world transform to its parent without
        // changing the mesh's world-space position or creating another actor.
        const root = playerRef.current;
        actor.getWorldPosition(landingWorld);
        const landingYaw = root.rotation.y + actor.rotation.y;
        root.position.copy(landingWorld);
        root.rotation.y = landingYaw;
        actor.position.set(0, 0, 0);
        actor.rotation.y = 0;
        root.updateWorldMatrix(true, true);
        transferred.current = true;
      }
      return;
    }

    const t = phase === "jump"
      ? easeInOut(jumpTime.current / JUMP_TRAVEL_SECONDS)
      : 0;
    progress.current = t;
    // Take the opposite (negative-yaw) turn, then keep a subtle left-facing
    // profile while travelling from the page's right toward the world frame.
    // Positive 0.27 offsets the saved facing by about 15 degrees; do not
    // modify the screen-space walking path or the eventual jump trajectory.
    const finalYaw = DEFAULT_SPAWN.playerYaw + 0.27;
    const absoluteYaw = THREE.MathUtils.lerp(-0.12, finalYaw, easeInOut(turn.current / 0.34));
    actor.rotation.y = absoluteYaw - DEFAULT_SPAWN.playerYaw;

    motion.moving = phase === "approach" && advancing && turn.current >= 0.34 && walk.current < 1;
    motion.sprinting = false;
    motion.airborne = phase === "jump" && t < 1;
    motion.verticalSpeed = motion.airborne ? Math.cos(t * Math.PI) * 4.5 : 0;

    if (phase === "jump" && jumpTime.current >= JUMP_SECONDS && !landed.current) {
      // Don't snap to the original spawn. Keep the current actor transform;
      // the following 'inside' frame transfers that transform to the player.
      landed.current = true;
      onLand();
    }
  }, -1);
  return null;
}

function ScissoredWorldRenderer({ frameRef, phase, progress, walkProgress, playerRef, actorRef }: {
  frameRef: RefObject<HTMLDivElement | null>;
  phase: EntrancePhase;
  progress: { current: number };
  walkProgress: { current: number };
  playerRef: RefObject<THREE.Group | null>;
  actorRef: RefObject<THREE.Group | null>;
}) {
  const { gl, scene, camera } = useThree();
  const pageCamera = useMemo(() => new THREE.PerspectiveCamera(50, 1, 0.05, 1000), []);
  const introAnchor = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const pagePosition = useMemo(() => new THREE.Vector3(), []);
  const pageRotation = useMemo(() => new THREE.Quaternion(), []);
  const transparent = useMemo(() => new THREE.Color(0x000000), []);
  const worldBackground = useMemo(() => new THREE.Color(0x171717), []);
  const pageOffset = useMemo(() => new THREE.Vector3(0, 0.96, PAGE_START_DEPTH), []);
  const focusOffset = useMemo(() => new THREE.Vector3(0, 0.96, 0), []);
  const projectionSample = useMemo(() => new THREE.Vector3(), []);
  const projectionRay = useMemo(() => new THREE.Vector3(), []);
  const projectionForward = useMemo(() => new THREE.Vector3(), []);
  const footWorld = useMemo(() => new THREE.Vector3(), []);
  const projectedLocal = useMemo(() => new THREE.Vector3(), []);
  const edgeLocal = useRef(new THREE.Vector3());

  // A single WebGL renderer performs a rectangular world pass, followed by
  // a page-wide pass for the SAME Steve mesh. The player's movement path
  // is defined in page coordinates until the mandatory Space jump.
  useFrame(() => {
    const frame = frameRef.current;
    const actor = actorRef.current;
    const root = playerRef.current;
    if (!frame || !actor || !root || !(camera instanceof THREE.PerspectiveCamera)) return;
    const rect = frame.getBoundingClientRect();
    const W = gl.domElement.clientWidth;
    const H = gl.domElement.clientHeight;
    if (!W || !H || rect.width < 10 || rect.height < 10) return;
    const dpr = gl.getPixelRatio();
    const frameX = rect.left + 2;
    const frameY = rect.top + 2;
    const frameW = Math.max(1, rect.width - 4);
    const frameH = Math.max(1, rect.height - 4);

    if (phase !== "inside") {
      // Camera stays anchored at Steve's START, so a walk toward the
      // frame actually looks like travel instead of a treadmill animation.
      introAnchor.set(0, 0, -INTRO_DISTANCE);
      root.localToWorld(introAnchor);
      pagePosition.copy(introAnchor).add(pageOffset);
      target.copy(introAnchor).add(focusOffset);
      pageCamera.position.copy(pagePosition);
      pageCamera.lookAt(target);
      pageCamera.aspect = W / H;
      pageCamera.fov = camera.fov;
      pageCamera.near = camera.near;
      pageCamera.far = camera.far;
      pageCamera.setViewOffset(W, H,
        -(0.815 - 0.5) * W, -(0.54 - 0.5) * H, W, H);
      pageCamera.updateMatrixWorld(true);
      pageCamera.updateProjectionMatrix();

      if (phase === "approach") {
        const step = walkProgress.current;
        // 4–5 visible steps, diagonally left: about 82% to 66% of page width.
        // These targets use the actual frame coordinates, not a fixed pixel
        // offset, so the path remains meaningful at different window sizes.
        const screenX = THREE.MathUtils.lerp(W * 0.815,
          frameX + frameW * 0.705, step);
        const screenFeetY = THREE.MathUtils.lerp(H - 12,
          Math.min(H - 8, frameY + frameH + 22), step);
        // Perspective makes him gradually smaller without scaling the mesh.
        const depth = THREE.MathUtils.lerp(PAGE_START_DEPTH, PAGE_EDGE_DEPTH, step);
        projectionSample.set(2 * screenX / W - 1, 1 - 2 * screenFeetY / H, 0.5);
        projectionSample.unproject(pageCamera);
        projectionRay.copy(projectionSample).sub(pageCamera.position).normalize();
        pageCamera.getWorldDirection(projectionForward);
        const forwardFraction = Math.max(0.01, projectionRay.dot(projectionForward));
        footWorld.copy(pageCamera.position).addScaledVector(projectionRay, depth / forwardFraction);
        root.updateWorldMatrix(true, false);
        projectedLocal.copy(footWorld);
        root.worldToLocal(projectedLocal);
        actor.position.copy(projectedLocal);
        edgeLocal.current.copy(projectedLocal);
      } else if (phase === "jump") {
        const jump = progress.current;
        actor.position.lerpVectors(edgeLocal.current, EXPERIMENTAL_LANDING_LOCAL, jump);
        actor.position.y += 1.25 * Math.sin(Math.PI * jump);
      }
    }

    // Wait for asynchronous GLTF descendants to appear; always use the
    // *same* StevePlacement object in layer 1 for both render passes.
    root.traverse((object) => object.layers.set(1));
    gl.autoClear = false;
    gl.setScissorTest(false);
    gl.setViewport(0, 0, Math.round(W * dpr), Math.round(H * dpr));
    gl.setClearColor(transparent, 0);
    gl.clear(true, true, true);

    const wx = Math.round(frameX * dpr);
    const wy = Math.round((H - frameY - frameH) * dpr);
    const ww = Math.round(frameW * dpr);
    const wh = Math.round(frameH * dpr);
    camera.aspect = frameW / frameH;
    camera.updateProjectionMatrix();
    camera.layers.set(0);
    if (phase === "inside") camera.layers.enable(1);
    gl.setViewport(wx, wy, ww, wh);
    gl.setScissor(wx, wy, ww, wh);
    gl.setScissorTest(true);
    gl.setClearColor(worldBackground, 1);
    gl.clear(true, true, true);
    gl.render(scene, camera);

    if (phase !== "inside") {
      const blend = phase === "jump" ? progress.current : 0;
      const vx = THREE.MathUtils.lerp(0, frameX, blend);
      const vy = THREE.MathUtils.lerp(0, frameY, blend);
      const vw = THREE.MathUtils.lerp(W, frameW, blend);
      const vh = THREE.MathUtils.lerp(H, frameH, blend);

      pageRotation.copy(pageCamera.quaternion);
      pageCamera.position.lerpVectors(pagePosition, camera.position, blend);
      pageCamera.quaternion.slerpQuaternions(pageRotation, camera.quaternion, blend);
      pageCamera.aspect = vw / vh;
      pageCamera.fov = camera.fov;
      pageCamera.near = camera.near;
      pageCamera.far = camera.far;
      pageCamera.clearViewOffset();
      if (blend < 0.9999) {
        pageCamera.setViewOffset(vw, vh,
          -(0.815 - 0.5) * W * (1 - blend),
          -(0.54 - 0.5) * H * (1 - blend), vw, vh);
      }
      pageCamera.layers.set(1);
      pageCamera.updateMatrixWorld(true);
      pageCamera.updateProjectionMatrix();
      gl.setScissorTest(false);
      // Preserve the world depth buffer once both cameras/viewport align.
      if (blend < 0.999999) gl.clearDepth();
      const px = Math.round(vx * dpr);
      const py = Math.round((H - vy - vh) * dpr);
      gl.setViewport(px, py, Math.round(vw * dpr), Math.round(vh * dpr));
      gl.setScissor(px, py, Math.round(vw * dpr), Math.round(vh * dpr));
      gl.setScissorTest(true);
      gl.render(scene, pageCamera);
    }
    gl.setScissorTest(false);
    gl.setViewport(0, 0, Math.round(W * dpr), Math.round(H * dpr));
    gl.setClearColor(transparent, 0);
  }, 1);
  return null;
}

export default function WorldCanvas({
  onReady,
  orientation,
  selected,
  cameraMode,
  chestPlacements,
  openChestId,
  onOpenChestIdChange,
  onNearbyChestIdChange,
  pointerLocked,
  onCanvasCreated,
  gameplayEnabled,
  frameRef,
  entrancePhase,
  advancing,
  onBoundary,
  onLand,
}: {
  onReady: () => void;
  orientation: "source" | "upright";
  selected: SurfaceSample | null;
  cameraMode: CameraMode;
  chestPlacements: readonly ChestPlacement[];
  openChestId: ChestId | null;
  onOpenChestIdChange: (id: ChestId | null) => void;
  onNearbyChestIdChange: (id: ChestId | null) => void;
  pointerLocked: boolean;
  onCanvasCreated: (canvas: HTMLCanvasElement) => void;
  gameplayEnabled: boolean;
  frameRef: RefObject<HTMLDivElement | null>;
  entrancePhase: EntrancePhase;
  advancing: boolean;
  onBoundary: () => void;
  onLand: () => void;
}) {
  const playerRef = useRef<THREE.Group>(null);
  const actorRef = useRef<THREE.Group>(null);
  const entranceProgress = useRef(0);
  const entranceWalkProgress = useRef(0);
  const terrainRef = useRef<THREE.Group>(null);
  const motion = useRef({ moving: false, sprinting: false, airborne: false, verticalSpeed: 0 });
  const cameraLook = useRef<CameraLook>({
    yaw: DEFAULT_SPAWN.cameraYaw,
    pitch: DEFAULT_SPAWN.cameraPitch,
    initialized: false,
  });

  useEffect(() => {
    if (!pointerLocked) return;
    const onMouseMove = (event: MouseEvent) => {
      // Clamping anomalous deltas protects against sudden camera flips.
      const dx = THREE.MathUtils.clamp(event.movementX, -140, 140);
      const dy = THREE.MathUtils.clamp(event.movementY, -140, 140);
      cameraLook.current.yaw -= dx * 0.0025;
      cameraLook.current.pitch = THREE.MathUtils.clamp(
        cameraLook.current.pitch + dy * 0.0025, -0.18, 1.20
      );
    };
    document.addEventListener("mousemove", onMouseMove);
    return () => document.removeEventListener("mousemove", onMouseMove);
  }, [pointerLocked]);

  return createPortal(
    <Canvas
      onCreated={({ gl }) => onCanvasCreated(gl.domElement)}
      camera={{
        position: [
          DEFAULT_SPAWN.position[0] + Math.sin(DEFAULT_SPAWN.cameraYaw) * Math.cos(DEFAULT_SPAWN.cameraPitch) * 3.3,
          DEFAULT_SPAWN.position[1] + 1 + Math.sin(DEFAULT_SPAWN.cameraPitch) * 3.3,
          DEFAULT_SPAWN.position[2] + Math.cos(DEFAULT_SPAWN.cameraYaw) * Math.cos(DEFAULT_SPAWN.cameraPitch) * 3.3,
        ],
        fov: 50,
        near: 0.1,
        far: 1000,
      }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: 10, background: "transparent", pointerEvents: pointerLocked ? "auto" : "none" }}
    >
      <ambientLight intensity={1.5} onUpdate={(light) => light.layers.enable(1)} />

      <directionalLight
        position={[15, 30, 20]}
        intensity={2}
        onUpdate={(light) => light.layers.enable(1)}
      />

      <WorldWalkController
        active={gameplayEnabled && cameraMode === "follow" && orientation === "source" && openChestId === null}
        selected={selected}
        chestObstacles={chestPlacements}
        playerRef={playerRef}
        terrainRef={terrainRef}
        motion={motion.current}
        inputEnabled={pointerLocked && gameplayEnabled}
        cameraLook={cameraLook}
      />

      <PreviewCamera
        mode={cameraMode}
        selected={selected}
        playerRef={playerRef}
        cameraLook={cameraLook}
      />
      <FollowCameraOcclusion
        active={cameraMode === "follow" && orientation === "source"}
        playerRef={playerRef}
        terrainRef={terrainRef}
      />

      <Suspense fallback={null}>
        <Bounds
          key={orientation}
          fit={cameraMode === "world"}
          clip={cameraMode === "world"}
          observe={cameraMode === "world"}
          margin={1.25}
        >
          <WorldModel
            onReady={onReady}
            orientation={orientation}
            terrainRef={terrainRef}
          />
        </Bounds>
      </Suspense>

      {orientation === "source" && (
        <Suspense fallback={null}>
          <PortfolioChestRow
            placements={chestPlacements}
            playerRef={playerRef}
            active={gameplayEnabled && cameraMode === "follow" && Boolean(selected)}
            openId={openChestId}
            onOpenChange={onOpenChestIdChange}
            onNearbyChange={onNearbyChestIdChange}
            keyboardEnabled={pointerLocked && gameplayEnabled && openChestId === null}
          />
        </Suspense>
      )}

      {orientation === "source" && selected && (
        <group ref={playerRef} position={selected.world} rotation={[0, DEFAULT_SPAWN.playerYaw, 0]}>
          <group ref={actorRef} position={[0, 0, -INTRO_DISTANCE]} rotation={[0, -0.12 - DEFAULT_SPAWN.playerYaw, 0]}>
            <Suspense fallback={null}>
              <StevePlacement motion={motion.current} />
            </Suspense>
          </group>

          {/* Footprint is gameplay-only; it should not float on the webpage. */}
          <mesh visible={gameplayEnabled}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.04, 0]}
          >
            <ringGeometry args={[0.36, 0.46, 32]} />
            <meshBasicMaterial
              color="#facc15"
              side={THREE.DoubleSide}
              depthTest={true}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
      <SharedSteveEntrance phase={entrancePhase} advancing={advancing}
        playerRef={playerRef} actorRef={actorRef} motion={motion.current}
        progress={entranceProgress} walkProgress={entranceWalkProgress}
        onBoundary={onBoundary} onLand={onLand} />
      <ScissoredWorldRenderer frameRef={frameRef} phase={entrancePhase}
        progress={entranceProgress} walkProgress={entranceWalkProgress}
        playerRef={playerRef} actorRef={actorRef} />
    </Canvas>, document.body
  );
}
