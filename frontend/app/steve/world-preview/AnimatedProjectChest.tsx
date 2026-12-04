"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";

const CHEST_URL = "/models/minecraft_chest.glb";
const REACH = 2.4;

// TASK 18.2B: directly interpolate the exported lid bone's quaternion keys.
// This does not rely on AnimationMixer playback state or the clip's loop mode.
function findLidPose(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
  let best: {
    node: THREE.Object3D;
    closed: THREE.Quaternion;
    opened: THREE.Quaternion;
    degrees: number;
    track: string;
  } | null = null;

  for (const clip of clips) {
    for (const track of clip.tracks) {
      if (!(track instanceof THREE.QuaternionKeyframeTrack)) continue;
      if (!track.name.endsWith(".quaternion")) continue;
      const nodeName = track.name.slice(0, -".quaternion".length);
      const node = root.getObjectByName(nodeName);
      if (!node || track.times.length < 2) continue;
      const closed = new THREE.Quaternion().fromArray(track.values, 0).normalize();
      for (let i = 1; i < track.times.length; i++) {
        const opened = new THREE.Quaternion()
          .fromArray(track.values, i * 4).normalize();
        const degrees = THREE.MathUtils.radToDeg(closed.angleTo(opened));
        if (!best || degrees > best.degrees) {
          best = { node, closed, opened, degrees, track: track.name };
        }
      }
    }
  }

  if (!best || best.degrees < 5) {
    throw new Error(
      "Chest lid animation has no resolvable animated bone with at least " +
      "5 degrees of rotation. Verify the GLB's clip and skeleton."
    );
  }
  return best;
}

type Props = {
  position: [number, number, number];
  playerRef: RefObject<THREE.Group | null>;
  active: boolean;
  open: boolean;
  onOpenChange: (value: boolean) => void;
  onNearChange: (value: boolean) => void;
};

export default function AnimatedProjectChest({
  position,
  playerRef,
  active,
  open,
  onOpenChange,
  onNearChange,
}: Props) {
  const { scene, animations } = useGLTF(CHEST_URL);
  const progress = useRef(0);
  const near = useRef(false);
  const playerWorld = useMemo(() => new THREE.Vector3(), []);

  const rig = useMemo(() => {
    const copy = cloneSkeleton(scene);
    copy.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(copy);
    if (bounds.isEmpty()) throw new Error("Chest GLB has empty geometry.");
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(longest) || longest <= 0) {
      throw new Error("Chest GLB has invalid dimensions.");
    }
    const scale = 1 / longest;
    const offset: [number, number, number] = [
      -center.x * scale,
      -bounds.min.y * scale,
      -center.z * scale,
    ];
    const lid = findLidPose(copy, animations);
    lid.node.quaternion.copy(lid.closed);
    console.info("[Soulwitch chest] animating", lid.track,
      "through", lid.degrees.toFixed(1), "degrees");
    return { copy, scale, offset, lid };
  }, [scene, animations]);

  useEffect(() => {
    return () => {
      onNearChange(false);
      onOpenChange(false);
      // The cloned bone pose needs no mixer cleanup. The cached GLB stays intact.
    };
  }, [rig, onNearChange, onOpenChange]);

  useEffect(() => {
    if (active) return;
    near.current = false;
    onNearChange(false);
    onOpenChange(false);
  }, [active, onNearChange, onOpenChange]);

  useEffect(() => {
    if (!active) return;
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest('input, textarea, select, [contenteditable="true"]')
      ) return;
      if (event.code === "KeyE" && !event.repeat && near.current) {
        event.preventDefault();
        onOpenChange(!open);
      } else if (event.code === "Escape" && open) {
        event.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [active, open, onOpenChange]);

  useFrame((_, frameDelta) => {
    const player = playerRef.current;
    let isNear = false;
    if (active && player) {
      player.getWorldPosition(playerWorld);
      const dx = playerWorld.x - position[0];
      const dz = playerWorld.z - position[2];
      isNear = dx * dx + dz * dz <= REACH * REACH &&
        Math.abs(playerWorld.y - position[1]) <= 1.6;
    }
    if (isNear !== near.current) {
      near.current = isNear;
      onNearChange(isNear);
      if (!isNear && open) onOpenChange(false);
    }

    const dt = Math.min(frameDelta, 0.05);
    progress.current = THREE.MathUtils.damp(progress.current, open ? 1 : 0, 7, dt);
    const eased = THREE.MathUtils.smoothstep(progress.current, 0, 1);
    rig.lid.node.quaternion.copy(rig.lid.closed).slerp(rig.lid.opened, eased);
  });

  return (
    <group position={position}>
      <group scale={rig.scale} position={rig.offset}>
        <primitive object={rig.copy} />
      </group>
    </group>
  );
}
