"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { CameraLook, SurfaceSample } from "./WorldCanvas";
import { DEFAULT_SPAWN } from "./worldSpawn";
import type { ChestPlacement } from "./chestRegistry";

type Motion = { moving: boolean; sprinting: boolean; airborne: boolean; verticalSpeed: number };

type Props = {
  active: boolean;
  inputEnabled: boolean;
  cameraLook: RefObject<CameraLook>;
  selected: SurfaceSample | null;
  chestObstacles: readonly ChestPlacement[];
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
  inputEnabled,
  cameraLook,
  selected,
  chestObstacles,
  playerRef,
  terrainRef,
  motion,
}: Props) {
  const keys = useRef(new Set<string>());
  const inputEnabledRef = useRef(inputEnabled);
  // TASK 17.4.3B: velocity-driven descent; never teleport down three blocks.
  const verticalVelocity = useRef(0);
  const falling = useRef(false);
  // TASK 17.4.4A: one-shot Space input, consumed only on the first frame.
  const jumpQueued = useRef(false);
  // TASK 17.4.5: sprint. Smooth speed changes without altering gravity.
  const horizontalSpeed = useRef(2.4);
  const lastBlockReport = useRef({ reason: "", time: 0 });

  useEffect(() => {
    inputEnabledRef.current = inputEnabled;
    if (!inputEnabled) {
      keys.current.clear();
      jumpQueued.current = false;
      motion.moving = false;
      motion.sprinting = false;
    }
  }, [inputEnabled, motion]);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const down = useMemo(() => new THREE.Vector3(0, -1, 0), []);

  useEffect(() => {
    keys.current.clear();
    verticalVelocity.current = 0;
    falling.current = false;
    jumpQueued.current = false;
    motion.moving = false;
    motion.sprinting = false;
    motion.airborne = false;
    motion.verticalSpeed = 0;

    if (!active) return;

    const onDown = (event: KeyboardEvent) => {
      if (!inputEnabledRef.current) return;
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
      jumpQueued.current = false;
      motion.moving = false;
      motion.sprinting = false;
      motion.airborne = false;
      motion.verticalSpeed = 0;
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
    verticalVelocity.current = 0;
    falling.current = false;
    jumpQueued.current = false;
    motion.moving = false;
    motion.sprinting = false;
    motion.airborne = false;
    motion.verticalSpeed = 0;

    if (selected && playerRef.current) {
      playerRef.current.position.set(...selected.world);
      playerRef.current.rotation.y = DEFAULT_SPAWN.playerYaw;
    }
  }, [selected, playerRef, motion]);

  useFrame((_, frameDelta) => {
    const player = playerRef.current;
    const terrain = terrainRef.current;
    // During the webpage entrance, SharedSteveEntrance owns the animation.
    // Reset motion only while this controller owns in-world movement.
    if (!active || !selected || !player || !terrain) return;
    motion.moving = false;
    motion.sprinting = false;
    motion.airborne = false;
    motion.verticalSpeed = 0;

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

    // Keep 45-degree steering, but anchor movement to the mouse camera.
    // This avoids feedback where Steve's changing body yaw turns the controls.
    const baseline = cameraLook.current.yaw;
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
      // TASK 17.4.6C: start the ground ray above Steve's whole body.
      // The previous +1.1 origin could miss a nearby upper ledge after
      // Steve's feet dropped below its top, perpetuating an embedded pose.
      const probeHeight = PLAYER_HEAD + 0.2;
      origin.set(x, feet + probeHeight, z);
      raycaster.set(origin, down);
      raycaster.near = 0;
      raycaster.far = probeHeight + MAX_FALL + 0.12;
      return raycaster.intersectObject(terrain, true).find((hit) =>
        !unsuitableGround(hit.object.name) && worldNormalY(hit) >= 0.78 &&
        hit.point.y <= feet + MAX_STEP_UP + HEIGHT_EPSILON
      );
    };

    // TASK 17.4.6C: use a full, eight-direction footprint near ledges.
    // The one-point and four-point approaches miss diagonal corners and can
    // pick a lower floor while Steve's body still overlaps the upper ledge.
    // Keep upper-footprint support until his entire foot radius clears it.
    const sampleGroundWithEdgeSupport = (
      x: number,
      z: number,
      center: ReturnType<typeof sampleGround>
    ) => {
      const FOOT_RADIUS = 0.29;
      const diagonal = FOOT_RADIUS / Math.sqrt(2);
      const offsets: [number, number][] = [
        [FOOT_RADIUS, 0], [-FOOT_RADIUS, 0],
        [0, FOOT_RADIUS], [0, -FOOT_RADIUS],
        [diagonal, diagonal], [diagonal, -diagonal],
        [-diagonal, diagonal], [-diagonal, -diagonal],
      ];
      // Fast path: ordinary level walking keeps the original center probe.
      // Probe the whole footprint near a drop, ledge or during airborne motion.
      if (!falling.current && center &&
          Math.abs(center.point.y - feet) <= 0.025) return center;
      let best = center;
      // A nearby upper tread takes priority over a floor three blocks below.
      // A full-height upper block is *not* a step: the +0.65 limit stays.
      for (const [offsetX, offsetZ] of offsets) {
        const candidate = sampleGround(x + offsetX, z + offsetZ);
        if (!candidate) continue;
        const dy = candidate.point.y - feet;
        if (dy < -MAX_FALL - HEIGHT_EPSILON ||
            dy > MAX_STEP_UP + HEIGHT_EPSILON) continue;
        if (!best || candidate.point.y > best.point.y) best = candidate;
      }
      return best;
    };

    // Consume Space once. A held Space key does not trigger another jump.
    // Require an actual nearby supporting tread, not merely a stale flag.
    const jumpRequested = jumpQueued.current;
    jumpQueued.current = false;
    const standingGround = sampleGroundWithEdgeSupport(
      player.position.x,
      player.position.z,
      sampleGround(player.position.x, player.position.z)
    );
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
    let ground = sampleGroundWithEdgeSupport(
      nextX, nextZ, sampleGround(nextX, nextZ)
    );
    let groundDelta = ground ? ground.point.y - feet : null;
    let horizontalBlocked = false;
    // TASK 17.4.6C: while airborne, do not move sideways *into* a ledge
    // whose top is above Steve's feet; wait until his jump clears it.
    // This prevents a near-corner jump from intersecting the ledge side.
    if (hasInput && (
      groundDelta === null ||
      groundDelta > MAX_STEP_UP + HEIGHT_EPSILON ||
      (falling.current && groundDelta > HEIGHT_EPSILON) ||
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
      // TASK 17.4.6C: three forward rays, spanning Steve's width.
      // One centerline ray can miss diagonal corners while his torso clips.
      const blockingHit = (height: number) => {
        const sideX = -vz;
        const sideZ = vx;
        for (const sideOffset of [-0.25, 0, 0.25]) {
          origin.set(
            player.position.x + sideX * sideOffset,
            feet + height,
            player.position.z + sideZ * sideOffset
          );
          direction.set(vx, 0, vz);
          raycaster.set(origin, direction);
          raycaster.near = 0;
          raycaster.far = step + 0.22;
          const collision = raycaster.intersectObject(terrain, true).find((hit) =>
            hit.distance >= 0.055 &&
            !decorative(hit.object.name) &&
            worldNormalY(hit) < 0.65
          );
          if (collision) return collision;
        }
        return undefined;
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
    // Task 18.3D: independently block all five category chests.
    // Conservative horizontal footprint; gravity and vertical motion are untouched.
    if (hasInput && !horizontalBlocked) {
      for (const chest of chestObstacles) {
        const sameLevel = feet < chest.position[1] + 1.05 &&
          feet + 1.65 > chest.position[1] + 0.03;
        if (!sameLevel) continue;
        const c = Math.cos(chest.modelYaw);
        const s = Math.sin(chest.modelYaw);
        const clearanceToChest = (x: number, z: number) => {
          const dx = x - chest.position[0];
          const dz = z - chest.position[2];
          const lx = dx * c - dz * s;
          const lz = dx * s + dz * c;
          return Math.hypot(
            Math.max(0, Math.abs(lx) - chest.halfWidth),
            Math.max(0, Math.abs(lz) - chest.halfDepth)
          );
        };
        const before = clearanceToChest(player.position.x, player.position.z);
        const after = clearanceToChest(nextX, nextZ);
        const playerRadius = 0.27;
        if (after < playerRadius &&
            (before >= playerRadius || after < before - 0.001)) {
          horizontalBlocked = true;
          break;
        }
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
    // TASK 17.4.6: share existing physics state with the pose animator.
    motion.airborne = falling.current;
    motion.verticalSpeed = verticalVelocity.current;
  });

  return null;
}
