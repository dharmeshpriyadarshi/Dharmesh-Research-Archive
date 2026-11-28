"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  active: boolean;
  playerRef: RefObject<THREE.Group | null>;
  terrainRef: RefObject<THREE.Group | null>;
};

/**
 * TASK 17.4.3B — third-person obstruction guard.
 * Mount AFTER PreviewCamera so this constrains its final position each frame.
 * Never adjusts OrbitControls or the user's steering inputs.
 */
export default function FollowCameraOcclusion({ active, playerRef, terrainRef }: Props) {
  const { camera } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const focus = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const desiredDistance = useRef<number | null>(null);
  const wasOccluded = useRef(false);

  useFrame((_, frameDelta) => {
    if (!active || !playerRef.current || !terrainRef.current) {
      desiredDistance.current = null;
      wasOccluded.current = false;
      return;
    }
    const terrain = terrainRef.current;
    playerRef.current.getWorldPosition(focus);
    focus.y += 1.05;
    direction.copy(camera.position).sub(focus);
    const actualDistance = direction.length();
    if (actualDistance < 0.08) return;
    direction.divideScalar(actualDistance);
    right.crossVectors(direction, new THREE.Vector3(0, 1, 0)).normalize();
    if (right.lengthSq() < 0.1) right.set(1, 0, 0);

    if (desiredDistance.current === null) desiredDistance.current = actualDistance;
    // Respect user zoom/orbit changes when unobstructed. While obstructed,
    // remember the original distance so the camera can later move back out.
    if (!wasOccluded.current) desiredDistance.current = actualDistance;
    const wanted = Math.max(actualDistance, desiredDistance.current ?? actualDistance);

    terrain.updateWorldMatrix(true, true);
    let safeDistance = wanted;
    // Center + lateral offsets approximate a camera with a small radius.
    const offsets = [
      new THREE.Vector3(0, 0, 0),
      right.clone().multiplyScalar(0.13),
      right.clone().multiplyScalar(-0.13),
      new THREE.Vector3(0, 0.12, 0),
    ];
    for (const offset of offsets) {
      origin.copy(focus).add(offset);
      raycaster.set(origin, direction);
      raycaster.near = 0.12;
      raycaster.far = wanted;
      const obstruction = raycaster.intersectObject(terrain, true).find((hit) => {
        if (!hit.object.visible) return false;
        if (/(?:Short_Grass|Tall_Grass|Dandelion|Cornflower|Lilac|Pink_Tulip|Leaves|Leaf|Vines|Sapling|Bush|Fern)/i.test(hit.object.name)) {
          return false;
        }
        // Accept opaque geometry; ignore nearly invisible overlays.
        const object = hit.object as THREE.Mesh;
        const mat = object.material;
        const materials = Array.isArray(mat) ? mat : mat ? [mat] : [];
        return !materials.some((m) => m.transparent && m.opacity < 0.2);
      });
      if (obstruction) safeDistance = Math.min(safeDistance, Math.max(0.1, obstruction.distance - 0.2));
    }

    const occluded = safeDistance < wanted - 0.025;
    if (occluded) {
      // Move inward immediately: do not allow the camera to cross walls.
      camera.position.copy(focus).addScaledVector(direction, safeDistance);
    } else if (wasOccluded.current) {
      // Ease back out when the obstruction clears, rather than jumping.
      const restored = THREE.MathUtils.damp(
        actualDistance, wanted, 6, Math.min(frameDelta, 0.05)
      );
      camera.position.copy(focus).addScaledVector(direction, restored);
    }
    wasOccluded.current = occluded || (
      wasOccluded.current && camera.position.distanceTo(focus) < wanted - 0.08
    );
    // Preserve target direction for the frame; PreviewCamera remains owner of
    // the orbit and its controls on subsequent frames.
    if (occluded || wasOccluded.current) camera.lookAt(focus);
  });
  return null;
}
