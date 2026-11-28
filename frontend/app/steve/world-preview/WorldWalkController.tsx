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
  // TASK 17.4.3B: velocity-driven descent; never teleport down three blocks.
  const verticalVelocity = useRef(0);
  const falling = useRef(false);
  const lastBlockReport = useRef({ reason: "", time: 0 });

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const down = useMemo(() => new THREE.Vector3(0, -1, 0), []);

  useEffect(() => {
    keys.current.clear();
    movementBasis.current = null;
    verticalVelocity.current = 0;
    falling.current = false;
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
    verticalVelocity.current = 0;
    falling.current = false;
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

    const dt = Math.min(Math.max(frameDelta, 0), 0.05);
    if (dt <= 0) return;
    const speed = 2.4;
    const step = speed * dt;
    const feet = player.position.y;
    const MAX_STEP_UP = 0.55;
    const MAX_STEP_DOWN = 0.55;
    const MAX_FALL = 3.15; // Three full blocks, with small geometric tolerance.
    const HEIGHT_EPSILON = 0.012;
    const GRAVITY = 18;
    const MAX_FALL_SPEED = 11;

    const lateral =
      Number(keys.current.has("KeyD") || keys.current.has("ArrowRight")) -
      Number(keys.current.has("KeyA") || keys.current.has("ArrowLeft"));
    const forward =
      Number(keys.current.has("KeyW") || keys.current.has("ArrowUp")) -
      Number(keys.current.has("KeyS") || keys.current.has("ArrowDown"));
    const hasInput = lateral !== 0 || forward !== 0;
    if (!hasInput) movementBasis.current = null;

    // Preserve v3 steering: A/D are 45° turns and S walks backwards.
    const baseline = hasInput
      ? (movementBasis.current ??= player.rotation.y + Math.PI)
      : player.rotation.y + Math.PI;
    const steer = lateral * Math.PI / 4;
    const backward = forward < 0 ? -1 : 1;
    const faceSide = Math.sin(steer);
    const faceForward = Math.cos(steer);
    const faceX = faceSide * Math.cos(baseline) - faceForward * Math.sin(baseline);
    const faceZ = -faceSide * Math.sin(baseline) - faceForward * Math.cos(baseline);
    const vx = hasInput ? faceX * backward : 0;
    const vz = hasInput ? faceZ * backward : 0;
    const nextX = player.position.x + vx * step;
    const nextZ = player.position.z + vz * step;

    terrain.updateWorldMatrix(true, true);
    const canonicalName = (name: string) => name.replace(/[._-]?\d+$/, "");
    const decorative = (name: string) => {
      const tag = canonicalName(name);
      return DECORATIVE.has(tag) ||
        /(?:Leaves|Leaf|Vines|Sapling|Flower|Bush|Fern)/i.test(tag);
    };
    const unsuitableGround = (name: string) =>
      decorative(name) || /(?:Fence|Window|Door|Roof|Wall|Ladder)/i.test(name);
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

    // Scan below the next foot location. The FIRST valid horizontal face is
    // the highest face, preventing a lower floor from being chosen through a
    // raised solid block. Three-block drops are candidates, not teleports.
    origin.set(nextX, feet + 1.1, nextZ);
    raycaster.set(origin, down);
    raycaster.near = 0;
    raycaster.far = 1.1 + MAX_FALL + 0.12;
    const groundHits = raycaster.intersectObject(terrain, true);
    const ground = groundHits.find((hit) =>
      !unsuitableGround(hit.object.name) && worldNormalY(hit) >= 0.78
    );
    const groundDelta = ground ? ground.point.y - feet : null;
    if (
      groundDelta === null ||
      groundDelta > MAX_STEP_UP + HEIGHT_EPSILON ||
      (!falling.current && groundDelta < -MAX_FALL - HEIGHT_EPSILON)
    ) {
      reportBlock(
        groundDelta === null ? "no supported ground" :
          groundDelta > MAX_STEP_UP ? "step too high" : "drop beyond three blocks",
        { feet, nextX, nextZ, groundDelta, limits: {
          up: MAX_STEP_UP, down: MAX_FALL,
        } }
      );
      return;
    }

    // Collision rays are used for lateral movement, not freefall. Low risers
    // are allowed only when an actual higher horizontal tread is confirmed.
    if (hasInput) {
      const blockingHit = (height: number) => {
        origin.set(player.position.x, feet + height, player.position.z);
        direction.set(vx, 0, vz);
        raycaster.set(origin, direction);
        raycaster.near = 0;
        raycaster.far = step + 0.22;
        return raycaster.intersectObject(terrain, true).find((hit) =>
          hit.distance >= 0.055 &&
          !decorative(hit.object.name) &&
          worldNormalY(hit) < 0.65
        );
      };
      const upperObstacle = blockingHit(MAX_STEP_UP + 0.06);
      const headObstacle = blockingHit(1.35);
      const lowObstacle = blockingHit(0.5);
      let climbableLip = false;
      if (lowObstacle && !upperObstacle && !headObstacle && !falling.current) {
        const lipX = lowObstacle.point.x + vx * 0.12;
        const lipZ = lowObstacle.point.z + vz * 0.12;
        origin.set(lipX, feet + 1.1, lipZ);
        raycaster.set(origin, down);
        raycaster.near = 0;
        raycaster.far = 1.1 + MAX_STEP_DOWN + 0.1;
        const lipSurface = raycaster.intersectObject(terrain, true).find((hit) =>
          !unsuitableGround(hit.object.name) && worldNormalY(hit) >= 0.78
        );
        const lipRise = lipSurface ? lipSurface.point.y - feet : null;
        climbableLip =
          lipRise !== null && lipRise > 0.04 &&
          lipRise <= MAX_STEP_UP + HEIGHT_EPSILON;
      }
      const obstacle = upperObstacle ?? headObstacle ?? (climbableLip ? null : lowObstacle);
      if (obstacle) {
        reportBlock("obstacle", { mesh: obstacle.object.name, distance: obstacle.distance });
        return;
      }
    }

    if (hasInput) {
      const targetYaw = Math.atan2(-faceX, -faceZ) - Math.PI;
      const diff = Math.atan2(
        Math.sin(targetYaw - player.rotation.y),
        Math.cos(targetYaw - player.rotation.y)
      );
      player.rotation.y += diff * (1 - Math.exp(-9 * dt));
    }

    let nextY = feet;
    if (!falling.current && groundDelta !== null &&
        groundDelta >= -MAX_STEP_DOWN - HEIGHT_EPSILON) {
      // Keep the proven half-block ascending and descending behavior.
      nextY = ground!.point.y;
      verticalVelocity.current = 0;
    } else {
      // Descend under gravity, including after keys are released.
      falling.current = true;
      verticalVelocity.current = Math.max(
        verticalVelocity.current - GRAVITY * dt, -MAX_FALL_SPEED
      );
      nextY = feet + verticalVelocity.current * dt;
      if (ground && nextY <= ground.point.y) {
        nextY = ground.point.y;
        verticalVelocity.current = 0;
        falling.current = false;
      }
    }

    player.position.set(nextX, nextY, nextZ);
    player.updateWorldMatrix(true, false);
    motion.moving = hasInput && !falling.current;
  });

  return null;
}
