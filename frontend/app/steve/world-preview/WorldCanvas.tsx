"use client";

import { Suspense, useEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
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

const WORLD_URL = ACTIVE_WORLD.modelUrl;

export type SurfaceSample = {
  world: [number, number, number];
  source: [number, number, number];
  mesh: string;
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
        cameraLook.current.yaw = (playerRef.current?.rotation.y ?? 0) + Math.PI;
        cameraLook.current.pitch = 0.48;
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
  onSurfaceSample,
  terrainRef,
}: {
  onReady: () => void;
  orientation: "source" | "upright";
  onSurfaceSample: (sample: SurfaceSample) => void;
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
        <primitive
          object={instance}
          onClick={(event: ThreeEvent<MouseEvent>) => {
            if (
              orientation !== "source" ||
              !event.nativeEvent.shiftKey
            ) {
              return;
            }

            event.stopPropagation();

            const source = instance.worldToLocal(
              event.point.clone()
            );

            onSurfaceSample({
              world: [
                event.point.x,
                event.point.y,
                event.point.z,
              ],
              source: [source.x, source.y, source.z],
              mesh: event.object.name || "Unnamed mesh",
            });
          }}
        />
      </group>
    </Center>
  );
}

export default function WorldCanvas({
  onReady,
  orientation,
  onSurfaceSample,
  selected,
  cameraMode,
  chestPlacements,
  openChestId,
  onOpenChestIdChange,
  onNearbyChestIdChange,
  pointerLocked,
  onCanvasCreated,
}: {
  onReady: () => void;
  orientation: "source" | "upright";
  onSurfaceSample: (sample: SurfaceSample) => void;
  selected: SurfaceSample | null;
  cameraMode: CameraMode;
  chestPlacements: readonly ChestPlacement[];
  openChestId: ChestId | null;
  onOpenChestIdChange: (id: ChestId | null) => void;
  onNearbyChestIdChange: (id: ChestId | null) => void;
  pointerLocked: boolean;
  onCanvasCreated: (canvas: HTMLCanvasElement) => void;
}) {
  const playerRef = useRef<THREE.Group>(null);
  const terrainRef = useRef<THREE.Group>(null);
  const motion = useRef({ moving: false, sprinting: false, airborne: false, verticalSpeed: 0 });
  const cameraLook = useRef<CameraLook>({ yaw: Math.PI, pitch: 0.48, initialized: false });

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

  return (
    <Canvas
      onCreated={({ gl }) => onCanvasCreated(gl.domElement)}
      camera={{
        position: [20, 18, 20],
        fov: 50,
        near: 0.1,
        far: 1000,
      }}
      dpr={[1, 1.5]}
      gl={{ antialias: true }}
      style={{ background: "#171717" }}
    >
      <ambientLight intensity={1.5} />

      <directionalLight
        position={[15, 30, 20]}
        intensity={2}
      />

      <WorldWalkController
        active={cameraMode === "follow" && orientation === "source" && openChestId === null}
        selected={selected}
        chestObstacles={chestPlacements}
        playerRef={playerRef}
        terrainRef={terrainRef}
        motion={motion.current}
        inputEnabled={pointerLocked}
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
            onSurfaceSample={onSurfaceSample}
            terrainRef={terrainRef}
          />
        </Bounds>
      </Suspense>

      {orientation === "source" && (
        <Suspense fallback={null}>
          <PortfolioChestRow
            placements={chestPlacements}
            playerRef={playerRef}
            active={cameraMode === "follow" && Boolean(selected)}
            openId={openChestId}
            onOpenChange={onOpenChestIdChange}
            onNearbyChange={onNearbyChestIdChange}
            keyboardEnabled={pointerLocked && openChestId === null}
          />
        </Suspense>
      )}

      {orientation === "source" && selected && (
        <group ref={playerRef} position={selected.world}>
          <Suspense fallback={null}>
            <StevePlacement motion={motion.current} />
          </Suspense>

          {/* Footprint at the selected terrain surface. */}
          <mesh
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
    </Canvas>
  );
}
