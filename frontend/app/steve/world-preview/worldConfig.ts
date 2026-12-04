/**
 * Soulwitch's World — single source of truth for the active GLB.
 *
 * Updating the asset path here switches the world file, but does NOT
 * automatically migrate collision geometry or chest coordinates.
 *
 * Current WorldCanvas uses <Center>, which may shift the displayed origin
 * if the exported model's bounds change. Keep scale/orientation consistent,
 * and revalidate chest anchors before activating a replacement GLB.
 */
export type WorldAsset = Readonly<{
  id: string;
  modelUrl: string;
  anchorSpace: "centered-preview-scene";
}>;

export const ACTIVE_WORLD: WorldAsset = {
  id: "soulwitch-preview",
  modelUrl: "/models/soulwitchs-world.glb",
  anchorSpace: "centered-preview-scene",
};
