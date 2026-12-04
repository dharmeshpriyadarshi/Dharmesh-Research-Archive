"use client";

import { useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";

const STEVE_URL = "/models/custom_steve.glb";
const PLAYER_HEIGHT = 1.8;

export default function StevePlacement({
  motion,
}: {
  motion: { moving: boolean; sprinting: boolean; airborne: boolean; verticalSpeed: number };
}) {
  const { scene } = useGLTF(STEVE_URL);

  const avatar = useMemo(() => {
    // Reuse the established skeleton-safe cloning approach.
    const copy = cloneSkeleton(scene);
    copy.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(copy);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());

    if (
      bounds.isEmpty() ||
      !Number.isFinite(size.y) ||
      size.y <= 0
    ) {
      throw new Error("Steve model has invalid geometry bounds.");
    }

    // The old HouseScene uses a different world scale.
    // Normalize this model to approximately 1.8 scene units.
    const scale = PLAYER_HEIGHT / size.y;

    const offset: [number, number, number] = [
      -center.x * scale,
      -bounds.min.y * scale,
      -center.z * scale,
    ];

    const head = copy.getObjectByName("Head");
    const leftArm = copy.getObjectByName("LeftArm");
    const rightArm = copy.getObjectByName("RightArm");
    const leftLeg = copy.getObjectByName("LeftLeg");
    const rightLeg = copy.getObjectByName("RightLeg");

    if (!head || !leftArm || !rightArm || !leftLeg || !rightLeg) {
      throw new Error(
        "Custom Steve animation nodes are missing."
      );
    }

    const idle = {
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      headBaseX: head.rotation.x,
      headBaseY: head.rotation.y,
      headBaseZ: head.rotation.z,
      leftArmBaseX: leftArm.rotation.x,
      rightArmBaseX: rightArm.rotation.x,
      leftLegBaseX: leftLeg.rotation.x,
      rightLegBaseX: rightLeg.rotation.x,
    };

    return { copy, scale, offset, idle };
  }, [scene]);

  // TASK 17.4.2: event-based idle gestures.
  // Only one idle gesture runs at once; locomotion always takes priority.
  const walkPhase = useRef(0);
  const walkBlend = useRef(0);
  const sprintBlend = useRef(0);
  // TASK 17.4.6: airborne animation. No changes to player physics.
  const airBlend = useRef(0);
  const takeoffTimer = useRef(0);
  const landingTimer = useRef(0);
  const wasAirborne = useRef(false);
  const wasWalking = useRef(false);

  type Gesture = "glance" | "arm" | "posture";
  const randomBetween = (min: number, max: number) =>
    min + Math.random() * (max - min);
  const nextTimes = () => ({
    glance: randomBetween(4, 9),
    arm: randomBetween(6, 12),
    posture: randomBetween(8, 15),
  });

  const gesture = useRef({
    kind: null as Gesture | null,
    elapsed: 0,
    duration: 1,
    cooldown: 0,
    due: nextTimes(),
    headYaw: 0,
    headRoll: 0,
    leftArm: 0,
    rightArm: 0,
    leftLeg: 0,
    rightLeg: 0,
  });

  useFrame((_, frameDelta) => {
    const delta = Math.min(Math.max(frameDelta, 0), 0.05);
    const idle = avatar.idle;
    const state = gesture.current;
    const walking = motion.moving;
    const airborne = motion.airborne;
    const verticalSpeed = motion.verticalSpeed;
    if (airborne && !wasAirborne.current && verticalSpeed > 0.05) {
      takeoffTimer.current = 0.14;
    }
    if (!airborne && wasAirborne.current) {
      landingTimer.current = 0.24;
    }
    wasAirborne.current = airborne;
    takeoffTimer.current = Math.max(0, takeoffTimer.current - delta);
    landingTimer.current = Math.max(0, landingTimer.current - delta);

    airBlend.current = THREE.MathUtils.damp(
      airBlend.current, airborne ? 1 : 0, airborne ? 18 : 15, delta
    );
    const takeoffProgress = 1 - takeoffTimer.current / 0.14;
    const takeoffWeight = takeoffTimer.current > 0
      ? Math.sin(Math.PI * takeoffProgress) : 0;
    const landingProgress = 1 - landingTimer.current / 0.24;
    const landingWeight = landingTimer.current > 0
      ? Math.sin(Math.PI * landingProgress) : 0;
    const riseWeight = airborne
      ? THREE.MathUtils.clamp(verticalSpeed / 3.5, 0, 1) : 0;
    const fallWeight = airborne
      ? THREE.MathUtils.clamp(-verticalSpeed / 3.5, 0, 1) : 0;
    const airWeight = airBlend.current;
    // Suppress random idle gestures during airborne and landing poses.
    const locomoting = walking || airborne || landingTimer.current > 0;

    sprintBlend.current = THREE.MathUtils.damp(
      sprintBlend.current, walking && motion.sprinting ? 1 : 0, 8, delta
    );

    // Preserve the established Minecraft-style walking cycle.
    walkBlend.current = THREE.MathUtils.damp(
      walkBlend.current,
      walking ? 1 : 0,
      10,
      delta
    );
    const blend = walkBlend.current;
    if (walking) {
      walkPhase.current += delta * (9.5 + 6.5 * sprintBlend.current);
    }

    // An idle gesture is cancelled when walking starts. When walking stops,
    // restart the gesture timers so Steve has a genuine quiet interval.
    if (locomoting && !wasWalking.current) {
      state.kind = null;
      state.cooldown = 0;
    } else if (!locomoting && wasWalking.current) {
      state.kind = null;
      state.due = nextTimes();
      state.cooldown = 1.2;
    }
    wasWalking.current = locomoting;

    if (!locomoting) {
      state.due.glance -= delta;
      state.due.arm -= delta;
      state.due.posture -= delta;

      if (state.kind !== null) {
        state.elapsed += delta;
        if (state.elapsed >= state.duration) {
          state.kind = null;
          state.cooldown = randomBetween(2.5, 4.5);
        }
      } else if (state.cooldown > 0) {
        state.cooldown = Math.max(0, state.cooldown - delta);
      } else {
        const ready = (["glance", "arm", "posture"] as const).filter(
          (type) => state.due[type] <= 0
        );
        if (ready.length > 0) {
          const chosen = ready[Math.floor(Math.random() * ready.length)];
          state.kind = chosen;
          state.elapsed = 0;
          state.duration =
            chosen === "glance"
              ? randomBetween(1.6, 2.5)
              : chosen === "arm"
                ? randomBetween(1.2, 2.0)
                : randomBetween(1.8, 2.8);

          // Schedule the next gesture of this kind only after it fires.
          state.due[chosen] =
            chosen === "glance"
              ? randomBetween(4, 9)
              : chosen === "arm"
                ? randomBetween(6, 12)
                : randomBetween(8, 15);

          const side = Math.random() < 0.5 ? -1 : 1;
          state.headYaw =
            chosen === "glance" ? side * randomBetween(0.12, 0.24) : 0;
          state.headRoll =
            chosen === "glance"
              ? -side * randomBetween(0.015, 0.035)
              : chosen === "posture"
                ? side * 0.025
                : 0;
          state.leftArm =
            chosen === "arm" && side < 0 ? randomBetween(-0.12, -0.06) : 0;
          state.rightArm =
            chosen === "arm" && side > 0 ? randomBetween(-0.12, -0.06) : 0;
          state.leftLeg = chosen === "posture" ? side * 0.04 : 0;
          state.rightLeg = chosen === "posture" ? -side * 0.04 : 0;
        }
      }
    }

    // Gently ramp each single gesture in, hold it, and ease it out.
    const smooth = (x: number) => {
      const v = THREE.MathUtils.clamp(x, 0, 1);
      return v * v * (3 - 2 * v);
    };
    const progress = state.kind
      ? THREE.MathUtils.clamp(state.elapsed / state.duration, 0, 1)
      : 0;
    const envelope = state.kind
      ? smooth(progress / 0.28) *
        (1 - smooth((progress - 0.65) / 0.35))
      : 0;
    const idleWeight = envelope * (1 - blend) * (1 - airWeight) * (1 - landingWeight);
    const stride = Math.sin(walkPhase.current) * (0.6 + 0.13 * sprintBlend.current);
    const walkStride = stride * blend * (1 - airWeight) * (1 - landingWeight);
    const armSwing = stride * 0.8 * blend * (1 - airWeight) * (1 - landingWeight);

    // Pitch the head subtly at takeoff and landing.
    idle.head.rotation.x = THREE.MathUtils.damp(
      idle.head.rotation.x,
      idle.headBaseX - 0.06 * takeoffWeight +
        0.04 * riseWeight * airWeight - 0.04 * fallWeight * airWeight +
        0.07 * landingWeight,
      13, delta
    );

    // Damp actual bone angles as well so interrupting a glance or arm gesture
    // never snaps the mesh back into its resting pose.
    idle.head.rotation.y = THREE.MathUtils.damp(
      idle.head.rotation.y,
      idle.headBaseY + state.headYaw * idleWeight,
      12,
      delta
    );
    idle.head.rotation.z = THREE.MathUtils.damp(
      idle.head.rotation.z,
      idle.headBaseZ + state.headRoll * idleWeight,
      12,
      delta
    );
    idle.leftArm.rotation.x = THREE.MathUtils.damp(
      idle.leftArm.rotation.x,
      idle.leftArmBaseX + armSwing + state.leftArm * idleWeight -
        0.12 * takeoffWeight - 0.36 * riseWeight * airWeight +
        0.19 * fallWeight * airWeight + 0.13 * landingWeight,
      15,
      delta
    );
    idle.rightArm.rotation.x = THREE.MathUtils.damp(
      idle.rightArm.rotation.x,
      idle.rightArmBaseX - armSwing + state.rightArm * idleWeight -
        0.12 * takeoffWeight - 0.36 * riseWeight * airWeight +
        0.19 * fallWeight * airWeight + 0.13 * landingWeight,
      15,
      delta
    );
    idle.leftLeg.rotation.x = THREE.MathUtils.damp(
      idle.leftLeg.rotation.x,
      idle.leftLegBaseX - walkStride + state.leftLeg * idleWeight +
        0.24 * riseWeight * airWeight + 0.10 * fallWeight * airWeight -
        0.10 * landingWeight,
      15,
      delta
    );
    idle.rightLeg.rotation.x = THREE.MathUtils.damp(
      idle.rightLeg.rotation.x,
      idle.rightLegBaseX + walkStride + state.rightLeg * idleWeight -
        0.18 * riseWeight * airWeight + 0.10 * fallWeight * airWeight +
        0.10 * landingWeight,
      15,
      delta
    );
  });

  return (
    <group>
      <primitive
        object={avatar.copy}
        scale={avatar.scale}
        position={avatar.offset}
      />
    </group>
  );
}

useGLTF.preload(STEVE_URL);
