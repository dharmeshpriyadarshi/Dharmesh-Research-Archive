"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, useGLTF } from "@react-three/drei";
import AnimatedProjectChest from "./AnimatedProjectChest";
import { drawPixelText } from "./PixelText";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { ChestId, ChestPlacement } from "./chestRegistry";

type Props = {
  placements: readonly ChestPlacement[];
  playerRef: RefObject<THREE.Group | null>;
  active: boolean;
  keyboardEnabled: boolean;
  openId: ChestId | null;
  onOpenChange: (id: ChestId | null) => void;
  onNearbyChange: (id: ChestId | null) => void;
};

function findLidPose(root: THREE.Object3D, clips: THREE.AnimationClip[], kind: "single" | "double") {
  let best: {
    node: THREE.Object3D;
    closed: THREE.Quaternion;
    opened: THREE.Quaternion;
    degrees: number;
  } | null = null;
  for (const clip of clips) {
    if (kind === "double" && clip.name !== "Chest_Open") continue;
    for (const track of clip.tracks) {
      if (!(track instanceof THREE.QuaternionKeyframeTrack) || !track.name.endsWith(".quaternion")) continue;
      const node = root.getObjectByName(track.name.slice(0, -".quaternion".length));
      if (!node || track.times.length < 2) continue;
      const closed = new THREE.Quaternion().fromArray(track.values, 0).normalize();
      const start = kind === "double" ? track.times.length - 1 : 1;
      for (let i = start; i < track.times.length; i++) {
        const opened = new THREE.Quaternion().fromArray(track.values, i * 4).normalize();
        const degrees = THREE.MathUtils.radToDeg(closed.angleTo(opened));
        if (!best || degrees > best.degrees) best = { node, closed, opened, degrees };
      }
    }
  }
  if (!best || best.degrees < 5) throw new Error(`No usable ${kind} chest lid rotation found.`);
  return best;
}

function ChestNameTag({ label }: { label: string }) {
  // Sprite-style nameplate rendered in the 3D scene, not an HTML overlay.
  // Billboard always faces the viewer in World, Focus Steve, and Play/Follow.
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 112;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to render chest nameplate.");
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(15,15,15,0.64)";
    context.fillRect(0, 8, 512, 96);
    context.strokeStyle = "rgba(240,240,240,0.18)";
    context.lineWidth = 3;
    context.strokeRect(2, 10, 508, 92);
    context.imageSmoothingEnabled = false;
    drawPixelText(context, label, 256, 55, 4, "#ffffff");
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.magFilter = THREE.NearestFilter;
    return result;
  }, [label]);
  useEffect(() => () => texture.dispose(), [texture]);

  const width = Math.min(1.75, Math.max(1.13, label.length * 0.079));
  return (
    <Billboard follow position={[0, 1.934, 0]}>
      <mesh renderOrder={3000}>
        <planeGeometry args={[width, 0.36]} />
        <meshBasicMaterial map={texture} transparent depthTest={false}
          depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </Billboard>
  );
}

// Use the *actual* tested single-chest renderer, with its proven skeleton
// normalization and lid motion. The parent owns positioning and interaction.
const noInteraction = (_: boolean) => {};
function VerifiedSingleChest({ chest, open }: { chest: ChestPlacement; open: boolean }) {
  const unusedPlayerRef = useRef<THREE.Group | null>(null);
  return (
    <group position={chest.position} rotation={[0, chest.modelYaw, 0]}>
      <AnimatedProjectChest
        position={[0, 0, 0]}
        playerRef={unusedPlayerRef}
        active={false}
        open={open}
        onOpenChange={noInteraction}
        onNearChange={noInteraction}
      />
      <ChestNameTag label={chest.label} />
    </group>
  );
}

function ChestModel({ chest, open }: { chest: ChestPlacement; open: boolean }) {
  // The single model is rendered by VerifiedSingleChest instead.
  const url = "/models/minecraft_double_chest_animated.glb";
  const { scene, animations } = useGLTF(url);
  const progress = useRef(0);

  const rig = useMemo(() => {
    const copy = cloneSkeleton(scene);
    copy.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3().setFromObject(copy);
    if (bounds.isEmpty()) throw new Error("Chest GLB has no geometry.");
    const dimensions = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 1; // Calibrated double chest already has world-unit dimensions.
    const offset: [number, number, number] = [
      -center.x * scale, -bounds.min.y * scale, -center.z * scale,
    ];
    const lid = findLidPose(copy, animations, chest.kind);
    lid.node.quaternion.copy(lid.closed);
    return { copy, scale, offset, lid };
  }, [scene, animations, chest.kind]);

  useFrame((_, delta) => {
    progress.current = THREE.MathUtils.damp(progress.current, open ? 1 : 0, 7, Math.min(delta, 0.05));
    const eased = THREE.MathUtils.smoothstep(progress.current, 0, 1);
    rig.lid.node.quaternion.copy(rig.lid.closed).slerp(rig.lid.opened, eased);
  });

  return (
    <group position={chest.position} rotation={[0, chest.modelYaw, 0]}>
      <group position={rig.offset} scale={rig.scale}>
        <primitive object={rig.copy} />
      </group>
      <ChestNameTag label={chest.label} />
    </group>
  );
}

export default function PortfolioChestRow({
  placements, playerRef, active, keyboardEnabled, openId, onOpenChange, onNearbyChange,
}: Props) {
  const nearest = useRef<ChestId | null>(null);
  const playerPos = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (active) return;
    nearest.current = null;
    onNearbyChange(null);
    onOpenChange(null);
  }, [active, onNearbyChange, onOpenChange]);

  useFrame(() => {
    let best: ChestId | null = null;
    let shortest = Infinity;
    const player = playerRef.current;
    if (active && player) {
      player.getWorldPosition(playerPos);
      for (const chest of placements) {
        const dx = playerPos.x - chest.position[0];
        const dz = playerPos.z - chest.position[2];
        const vertical = Math.abs(playerPos.y - chest.position[1]);
        const distance = Math.hypot(dx, dz);
        // One nearest chest receives the interaction even if ranges overlap.
        if (vertical < 1.7 && distance < 2.4 && distance < shortest) {
          shortest = distance;
          best = chest.id;
        }
      }
    }
    if (nearest.current !== best) {
      nearest.current = best;
      onNearbyChange(best);
      if (openId && openId !== best) onOpenChange(null);
    }
  });

  useEffect(() => {
    if (!active) return;
    const keyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input,textarea,select,[contenteditable]")) return;
      if (event.code === "KeyE" && keyboardEnabled && !event.repeat && nearest.current) {
        event.preventDefault();
        onOpenChange(openId === nearest.current ? null : nearest.current);
      } else if (event.code === "Escape" && openId) {
        event.preventDefault();
        onOpenChange(null);
      }
    };
    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, [active, keyboardEnabled, openId, onOpenChange]);

  return (
    <group>
      {placements.map((chest) => chest.kind === "single" ? (
        <VerifiedSingleChest key={chest.id} chest={chest} open={openId === chest.id} />
      ) : (
        <ChestModel key={chest.id} chest={chest} open={openId === chest.id} />
      ))}
    </group>
  );
}
