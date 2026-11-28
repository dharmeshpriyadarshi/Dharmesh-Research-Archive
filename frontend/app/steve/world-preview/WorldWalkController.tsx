"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SurfaceSample } from "./WorldCanvas";

type Motion = { moving: boolean };

type Props = {
  active: boolean;
  selected: SurfaceSample | null;
  playerRef: RefObject<THREE.Group | null>;
  terrainRef: RefObject<THREE.Group | null>;
  motion: Motion;
};

// Mesh names audited from Soulwitch's actual GLB.
// Start with straightforward terrain and floor surfaces.
const WALKABLE = new Set([
  "Grass_Block",
  "Dirt",
  "Dirt_Path",
  "Cobblestone",
  "Stone",
  "Stone_Bricks",
  "Oak_Planks",
  "Gravel",
  "Sand",
  "Moss_Block",
  "Deepslate_Tiles",
  "White_Concrete",
]);

const DECORATIVE = new Set([
  "Short_Grass",
  "Tall_Grass",
  "Dandelion",
  "Cornflower",
  "Lilac",
  "Pink_Tulip",
  "Vines",
  "Cherry_Sapling",
  "Oak_Leaves",
  "Cherry_Leaves",
  "Acacia_Leaves",
]);

const MOVE_KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight",
]);

export default function WorldWalkController({
  active,
  selected,
  playerRef,
  terrainRef,
  motion,
}: Props) {
  const keys = useRef(new Set<string>());
  const movementBasis = useRef<number | null>(null);
  const lastBlockReport = useRef({ reason: "", time: 0 });

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const down = useMemo(() => new THREE.Vector3(0, -1, 0), []);

  useEffect(() => {
    keys.current.clear();
    movementBasis.current = null;
    motion.moving = false;

    if (!active) return;

    const onDown = (event: KeyboardEvent) => {
      const element = event.target;

      if (
        element instanceof HTMLElement &&
        element.closest("input,textarea,select,[contenteditable]")
      ) {
        return;
      }

      if (!MOVE_KEYS.has(event.code)) return;

      event.preventDefault();
      keys.current.add(event.code);
    };

    const onUp = (event: KeyboardEvent) => {
      keys.current.delete(event.code);
    };

    const reset = () => {
      keys.current.clear();
      movementBasis.current = null;
      motion.moving = false;
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", reset);

    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", reset);
      reset();
    };
  }, [active, motion]);

  useEffect(() => {
    keys.current.clear();
    movementBasis.current = null;
    motion.moving = false;

    if (selected && playerRef.current) {
      playerRef.current.position.set(...selected.world);
      playerRef.current.rotation.y = 0;
    }
  }, [selected, playerRef, motion]);

  useFrame((_, frameDelta) => {
    motion.moving = false;

    const player = playerRef.current;
    const terrain = terrainRef.current;
    if (!active || !selected || !player || !terrain) return;

    const lateral =
      Number(keys.current.has("KeyD") || keys.current.has("ArrowRight")) -
      Number(keys.current.has("KeyA") || keys.current.has("ArrowLeft"));
    const forward =
      Number(keys.current.has("KeyW") || keys.current.has("ArrowUp")) -
      Number(keys.current.has("KeyS") || keys.current.has("ArrowDown"));

    if (lateral === 0 && forward === 0) {
      movementBasis.current = null;
      return;
    }

    const dt = Math.min(frameDelta, 0.05);
    const speed = 2.4;
    const step = speed * dt;
    const feet = player.position.y;

    // W/Up moves forward; S/Down moves backward without spinning Steve.
    // A/Left and D/Right steer at 45 degrees instead of snapping 90 degrees.
    // Freeze the baseline during the current keypress so it cannot chase its
    // own rotation. Releasing all movement keys resets that baseline.
    const baseline = (movementBasis.current ??= player.rotation.y + Math.PI);
    const steer = lateral * Math.PI / 4;
    const backward = forward < 0 ? -1 : 1;
    const faceSide = Math.sin(steer);
    const faceForward = Math.cos(steer);
    const faceX = faceSide * Math.cos(baseline) - faceForward * Math.sin(baseline);
    const faceZ = -faceSide * Math.sin(baseline) - faceForward * Math.cos(baseline);
    const vx = faceX * backward;
    const vz = faceZ * backward;
    const nextX = player.position.x + vx * step;
    const nextZ = player.position.z + vz * step;

    terrain.updateWorldMatrix(true, true);

    // The imported GLB sometimes has mesh-name suffixes or generic mesh names.
    // Reject decorations, steep surfaces and large height changes first;
    // prefer known terrain names, but also accept a valid horizontal mesh.
    const canonicalName = (name: string) => name.replace(/[._-]?\d+$/, "");
    const decorative = (name: string) => {
      const tag = canonicalName(name);
      return DECORATIVE.has(tag) ||
        /(?:Leaves|Leaf|Vines|Sapling|Flower|Bush|Fern)/i.test(tag);
    };
    const unsuitableGround = (name: string) =>
      decorative(name) || /(?:Fence|Window|Door|Roof|Wall|Stairs?)/i.test(name);
    const worldNormalY = (hit: THREE.Intersection<THREE.Object3D>) => {
      if (!hit.face) return -1;
      return hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y;
    };

    const reportBlock = (reason: string, detail: unknown) => {
      const now = Date.now();
      if (
        lastBlockReport.current.reason === reason &&
        now - lastBlockReport.current.time < 2500
      ) return;
      lastBlockReport.current = { reason, time: now };
      console.info("[Soulwitch walking] movement blocked:", reason, detail);
    };

    origin.set(nextX, feet + 1.1, nextZ);
    raycaster.set(origin, down);
    raycaster.far = 2.2;
    const groundHits = raycaster.intersectObject(terrain, true);
    const groundCandidates = groundHits.filter((hit) =>
      !unsuitableGround(hit.object.name) &&
      worldNormalY(hit) >= 0.78 &&
      Math.abs(hit.point.y - feet) <= 0.3
    );
    const ground =
      groundCandidates.find((hit) => WALKABLE.has(canonicalName(hit.object.name))) ??
      groundCandidates[0];

    if (!ground) {
      reportBlock("no near-level ground", {
        feet,
        x: nextX,
        z: nextZ,
        sampleHits: groundHits.slice(0, 5).map((hit) => ({
          mesh: hit.object.name,
          y: hit.point.y,
          normalY: worldNormalY(hit),
        })),
      });
      return;
    }

    // Keep wall checks in place. Avoid treating floor or small decor as walls.
    const blockingHit = (height: number) => {
      origin.set(player.position.x, feet + height, player.position.z);
      direction.set(vx, 0, vz);
      raycaster.set(origin, direction);
      raycaster.far = step + 0.22;
      return raycaster.intersectObject(terrain, true).find((hit) =>
        hit.distance >= 0.055 &&
        !decorative(hit.object.name) &&
        worldNormalY(hit) < 0.65
      );
    };

    const obstacle = blockingHit(0.5) ?? blockingHit(1.35);
    if (obstacle) {
      reportBlock("obstacle", {
        mesh: obstacle.object.name,
        distance: obstacle.distance,
      });
      return;
    }

    // Only animate a turn once translation is actually accepted.
    // Ease toward the facing direction using shortest-path angular motion.
    const targetYaw = Math.atan2(-faceX, -faceZ) - Math.PI;
    const angularDifference = Math.atan2(
      Math.sin(targetYaw - player.rotation.y),
      Math.cos(targetYaw - player.rotation.y)
    );
    player.rotation.y += angularDifference * (1 - Math.exp(-9 * dt));
    player.position.set(nextX, ground.point.y, nextZ);
    player.updateWorldMatrix(true, false);
    motion.moving = true;
  });

  return null;
}
