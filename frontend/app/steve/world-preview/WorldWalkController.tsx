"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SurfaceSample } from "./WorldCanvas";

type Motion = { moving: boolean; sprinting: boolean };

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
  // TASK 17.4.4A: one-shot Space input, consumed only on the first frame.
  const jumpQueued = useRef(false);
  // TASK 17.4.5: sprint. Smooth speed changes without altering gravity.
  const horizontalSpeed = useRef(2.4);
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
    jumpQueued.current = false;
    motion.moving = false;
    motion.sprinting = false;

    if (!active) return;

    const onDown = (event: KeyboardEvent) => {
      const element = event.target;

      if (
        element instanceof HTMLElement &&
        element.closest("input,textarea,select,[contenteditable]")
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) jumpQueued.current = true;
        return;
      }
      if (event.code === "ShiftLeft") {
        keys.current.add(event.code);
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
      jumpQueued.current = false;
      motion.moving = false;
      motion.sprinting = false;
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
    jumpQueued.current = false;
    motion.moving = false;
    motion.sprinting = false;

    if (selected && playerRef.current) {
      playerRef.current.position.set(...selected.world);
      playerRef.current.rotation.y = 0;
    }
  }, [selected, playerRef, motion]);

  useFrame((_, frameDelta) => {
    motion.moving = false;
    motion.sprinting = false;
    const player = playerRef.current;
    const terrain = terrainRef.current;
    if (!active || !selected || !player || !terrain) return;

    const dt = Math.min(Math.max(frameDelta, 0), 0.05);
    if (dt <= 0) return;
    const sprintRequested = keys.current.has("ShiftLeft");
    const targetSpeed = sprintRequested ? 4.8 : 2.4; // 2x walking speed
    horizontalSpeed.current = THREE.MathUtils.damp(
      horizontalSpeed.current, targetSpeed, 9, dt
    );
    const step = horizontalSpeed.current * dt;
    const feet = player.position.y;
    const MAX_STEP_UP = 0.65;
    const MAX_STEP_DOWN = 0.55;
    const MAX_FALL = 3.15;
    const HEIGHT_EPSILON = 0.012;
    const GRAVITY = 18;
    const MAX_FALL_SPEED = 11;
    const JUMP_SPEED = 6.4; // ~1.1 blocks with gravity 18, before frame discretization.
    const PLAYER_HEAD = 1.75; // Provisional head clearance in GLB world units.

    const lateral =
      Number(keys.current.has("KeyD") || keys.current.has("ArrowRight")) -
      Number(keys.current.has("KeyA") || keys.current.has("ArrowLeft"));
    const forward =
      Number(keys.current.has("KeyW") || keys.current.has("ArrowUp")) -
      Number(keys.current.has("KeyS") || keys.current.has("ArrowDown"));
    const hasInput = lateral !== 0 || forward !== 0;
    if (!hasInput) movementBasis.current = null;

    // Keep the established 45-degree steering and backwards movement.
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
    const proposedX = player.position.x + vx * step;
    const proposedZ = player.position.z + vz * step;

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
    const sampleGround = (x: number, z: number) => {
      origin.set(x, feet + 1.1, z);
      raycaster.set(origin, down);
      raycaster.near = 0;
      raycaster.far = 1.1 + MAX_FALL + 0.12;
      // Select highest horizontal usable face, not a material name alone.
      return raycaster.intersectObject(terrain, true).find((hit) =>
        !unsuitableGround(hit.object.name) && worldNormalY(hit) >= 0.78
      );
    };

    // Consume Space once. A held Space key does not trigger another jump.
    // Require an actual nearby supporting tread, not merely a stale flag.
    const jumpRequested = jumpQueued.current;
    jumpQueued.current = false;
    const standingGround = sampleGround(player.position.x, player.position.z);
    const standingDelta = standingGround ? standingGround.point.y - feet : null;
    if (
      jumpRequested && !falling.current &&
      standingDelta !== null && Math.abs(standingDelta) <= 0.08
    ) {
      verticalVelocity.current = JUMP_SPEED;
      falling.current = true;
    }

    // Probe candidate horizontal step. A collision blocks horizontal movement,
    // but MUST NOT freeze the vertical jump or ongoing fall.
    let nextX = proposedX;
    let nextZ = proposedZ;
    let ground = sampleGround(nextX, nextZ);
    let groundDelta = ground ? ground.point.y - feet : null;
    let horizontalBlocked = false;
    if (hasInput && (
      groundDelta === null ||
      groundDelta > MAX_STEP_UP + HEIGHT_EPSILON ||
      (!falling.current && groundDelta < -MAX_FALL - HEIGHT_EPSILON)
    )) {
      horizontalBlocked = true;
      reportBlock(
        groundDelta === null ? "no supported ground" :
          groundDelta > MAX_STEP_UP ? "step too high" : "drop beyond three blocks",
        { feet, nextX, nextZ, groundDelta }
      );
    }

    if (hasInput && !horizontalBlocked) {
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
        horizontalBlocked = true;
        reportBlock("obstacle", { mesh: obstacle.object.name, distance: obstacle.distance });
      }
    }
    if (horizontalBlocked) {
      nextX = player.position.x;
      nextZ = player.position.z;
      ground = standingGround;
      groundDelta = standingDelta;
    }

    if (hasInput) {
      const targetYaw = Math.atan2(-faceX, -faceZ) - Math.PI;
      const diff = Math.atan2(
        Math.sin(targetYaw - player.rotation.y),
        Math.cos(targetYaw - player.rotation.y)
      );
      player.rotation.y += diff * (1 - Math.exp(-9 * dt));
    }

    // Preserve the proven half-block snap when grounded. Otherwise, integrate
    // the existing gravity model upward/downward and land only while descending.
    let nextY = feet;
    if (!falling.current && groundDelta !== null &&
        groundDelta <= MAX_STEP_UP + HEIGHT_EPSILON &&
        groundDelta >= -MAX_STEP_DOWN - HEIGHT_EPSILON) {
      nextY = ground!.point.y;
      verticalVelocity.current = 0;
    } else if (ground) {
      falling.current = true;
      verticalVelocity.current = Math.max(
        verticalVelocity.current - GRAVITY * dt, -MAX_FALL_SPEED
      );
      nextY = feet + verticalVelocity.current * dt;

      // On ascent, cast from near Steve's head to avoid jumping through ceilings.
      if (nextY > feet) {
        origin.set(nextX, feet + PLAYER_HEAD, nextZ);
        direction.set(0, 1, 0);
        raycaster.set(origin, direction);
        raycaster.near = 0;
        raycaster.far = nextY - feet + 0.08;
        const ceiling = raycaster.intersectObject(terrain, true).find((hit) =>
          hit.distance >= 0.015 && !decorative(hit.object.name)
        );
        if (ceiling) {
          nextY = Math.max(feet, Math.min(nextY, ceiling.point.y - PLAYER_HEAD - 0.06));
          verticalVelocity.current = 0;
          reportBlock("ceiling", { mesh: ceiling.object.name });
        }
      }
      if (
        verticalVelocity.current <= 0 &&
        ground.point.y <= feet + HEIGHT_EPSILON &&
        nextY <= ground.point.y
      ) {
        nextY = ground.point.y;
        verticalVelocity.current = 0;
        falling.current = false;
      }
    } else {
      // No supported landing surface: preserve prior safe position.
      reportBlock("no supported ground during vertical movement", { feet, nextX, nextZ });
      nextX = player.position.x;
      nextZ = player.position.z;
    }

    player.position.set(nextX, nextY, nextZ);
    player.updateWorldMatrix(true, false);
    motion.moving = hasInput && !falling.current && !horizontalBlocked;
    motion.sprinting = motion.moving && sprintRequested;
  });

  return null;
}
