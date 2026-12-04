"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import AnimatedProjectChest from "../world-preview/AnimatedProjectChest";

type ChestKind = "single" | "double";

type LidPose = {
  node: THREE.Object3D;
  closed: THREE.Quaternion;
  opened: THREE.Quaternion;
  degrees: number;
};

function findLidPose(
  root: THREE.Object3D,
  clips: THREE.AnimationClip[],
  kind: ChestKind
): LidPose {
  let best: LidPose | null = null;
  for (const clip of clips) {
    // The new double chest has explicit open and close clips.
    if (kind === "double" && clip.name !== "Chest_Open") continue;
    for (const track of clip.tracks) {
      if (!(track instanceof THREE.QuaternionKeyframeTrack)) continue;
      if (!track.name.endsWith(".quaternion")) continue;
      const name = track.name.slice(0, -".quaternion".length);
      const node = root.getObjectByName(name);
      if (!node || track.times.length < 2) continue;
      const closed = new THREE.Quaternion().fromArray(track.values, 0).normalize();
      // The single chest uses one clip; use its most-open pose.
      // The double chest uses the final pose of the Chest_Open clip.
      const final = track.times.length - 1;
      const last = kind === "double" ? final : final;
      for (let i = kind === "double" ? last : 1; i <= last; i++) {
        const opened = new THREE.Quaternion()
          .fromArray(track.values, 4 * i)
          .normalize();
        const degrees = THREE.MathUtils.radToDeg(closed.angleTo(opened));
        if (!best || degrees > best.degrees) {
          best = { node, closed, opened, degrees };
        }
      }
    }
  }
  if (!best || best.degrees < 5) {
    throw new Error(`Cannot identify moving lid for ${kind} chest.`);
  }
  return best;
}

function ChestModel({
  kind, position, open,
}: {
  kind: ChestKind;
  position: [number, number, number];
  open: boolean;
}) {
  const modelUrl = kind === "single"
    ? "/models/minecraft_chest.glb"
    : "/models/minecraft_double_chest_animated.glb";
  const { scene, animations } = useGLTF(modelUrl);
  const progress = useRef(0);

  const rig = useMemo(() => {
    const copy = cloneSkeleton(scene);
    copy.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3().setFromObject(copy);
    if (bounds.isEmpty()) throw new Error(`${kind} chest geometry is empty.`);
    const dimensions = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    // Match the live prototype: longest single-chest edge maps to 1 unit.
    // The calibrated double chest is ALREADY scaled in the GLB; do not normalize again.
    const scale = kind === "single"
      ? 1 / Math.max(dimensions.x, dimensions.y, dimensions.z)
      : 1;
    const offset: [number, number, number] = [
      -center.x * scale,
      -bounds.min.y * scale,
      -center.z * scale,
    ];
    const pose = findLidPose(copy, animations, kind);
    pose.node.quaternion.copy(pose.closed);
    return { copy, pose, scale, offset };
  }, [scene, animations, kind]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    progress.current = THREE.MathUtils.damp(progress.current, open ? 1 : 0, 7, dt);
    const eased = THREE.MathUtils.smoothstep(progress.current, 0, 1);
    rig.pose.node.quaternion.copy(rig.pose.closed).slerp(rig.pose.opened, eased);
  });

  return (
    <group position={position}>
      <group position={rig.offset} scale={rig.scale}>
        <primitive object={rig.copy} />
      </group>
    </group>
  );
}

// TASK 18.3B v2: reuse the live single chest renderer.
// The single chest is now rendered using the exact component proven in Soulwitch's World.
// No player is present in this lab, so proximity/keyboard interaction are disabled;
// its open state is controlled only by this page's buttons.
const ignoreInteraction = () => {};

// TASK 18.3B v3: calibratable single-chest facing.
// Rotate the complete proven single-chest component, not its lid bone or geometry.
function VerifiedSingleChest({open, yaw}: {open:boolean; yaw:number}) {
  const absentPlayer = useRef<THREE.Group | null>(null);
  return (
    <group position={[-1.35, 0, 0]} rotation={[0, THREE.MathUtils.degToRad(yaw), 0]}>
      <AnimatedProjectChest
        position={[0, 0, 0]}
        playerRef={absentPlayer}
        active={false}
        open={open}
        onOpenChange={ignoreInteraction}
        onNearChange={ignoreInteraction}
      />
    </group>
  );
}

function Scene({singleOpen, doubleOpen, singleYaw}: {singleOpen:boolean; doubleOpen:boolean; singleYaw:number}) {
  return (
    <Canvas camera={{position:[3.4,2.6,5.3], fov:44, near:0.03, far:100}}>
      <color attach="background" args={["#1b231d"]} />
      <ambientLight intensity={2} />
      <directionalLight position={[3,7,5]} intensity={3} />
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.035,0]}>
        <planeGeometry args={[7,4]} />
        <meshStandardMaterial color="#6b9669" roughness={1} />
      </mesh>
      <gridHelper args={[6,12,"#9fae83","#587057"]} position={[0,-0.025,0]} />
      <Suspense fallback={null}>
        <VerifiedSingleChest open={singleOpen} yaw={singleYaw} />
        <ChestModel kind="double" position={[1.05,0,0]} open={doubleOpen} />
      </Suspense>
      <OrbitControls makeDefault enableDamping minDistance={2.5} maxDistance={16} target={[0,0.65,0]} />
    </Canvas>
  );
}

export default function ChestCompareClient() {
  const [singleOpen, setSingleOpen] = useState(false);
  const [doubleOpen, setDoubleOpen] = useState(false);
  // Provisional -90° relative yaw; rotate in the lab until both latch sides face the same way.
  const [singleYaw, setSingleYaw] = useState(270);
  return (
    <main className="mx-auto max-w-6xl space-y-4 bg-neutral-950 p-4 text-neutral-100">
      <h1 className="text-2xl font-bold">Soulwitch — Chest Calibration Lab</h1>
      <p className="text-sm text-neutral-300">
        Temporary test page. Single chest (left) and calibrated double chest (right).
        Drag to rotate; scroll to zoom. Neither chest is placed in the main world.
      </p>
      <div className="h-[min(65vh,650px)] min-h-[400px] overflow-hidden border border-neutral-600">
        <Scene singleOpen={singleOpen} doubleOpen={doubleOpen} singleYaw={singleYaw} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2 border border-neutral-700 p-3">
          <p className="font-semibold">Single — Personal / Publications / Skills / Ideas</p>
          <button type="button" className="border border-neutral-400 px-3 py-2 hover:bg-neutral-800"
            onClick={()=>setSingleOpen(v=>!v)}>
            {singleOpen ? "Close single lid" : "Open single lid"}
          </button>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <button type="button" className="border border-neutral-400 px-3 py-2 hover:bg-neutral-800"
              onClick={() => setSingleYaw((yaw) => (yaw + 270) % 360)}>
              Rotate left 90°
            </button>
            <button type="button" className="border border-neutral-400 px-3 py-2 hover:bg-neutral-800"
              onClick={() => setSingleYaw((yaw) => (yaw + 90) % 360)}>
              Rotate right 90°
            </button>
            <span>Single yaw: {singleYaw > 180 ? singleYaw - 360 : singleYaw}°</span>
          </div>
        </div>
        <div className="space-y-2 border border-neutral-700 p-3">
          <p className="font-semibold">Double — Academic Projects</p>
          <button type="button" className="border border-neutral-400 px-3 py-2 hover:bg-neutral-800"
            onClick={()=>setDoubleOpen(v=>!v)}>
            {doubleOpen ? "Close double lid" : "Open double lid"}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="border border-neutral-400 px-3 py-2 hover:bg-neutral-800"
          onClick={()=>{setSingleOpen(true);setDoubleOpen(true)}}>Open both</button>
        <button type="button" className="border border-neutral-400 px-3 py-2 hover:bg-neutral-800"
          onClick={()=>{setSingleOpen(false);setDoubleOpen(false)}}>Close both</button>
      </div>
      <p className="text-sm text-amber-200">
        Turn the camera and compare latch sides. Use the single-chest rotation controls until
        both lids open away from the same front side. Record the resulting single yaw for the
        final chest placement registry. Texture colors remain unchanged.
      </p>
    </main>
  );
}
