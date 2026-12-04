/**
 * Soulwitch's World — category chest placement.
 * Anchor is the first DOUBLE chest's centre, from the user's surface inspector.
 * Preview coordinates may shift if the world GLB's bounds/Center change.
 */
export type ChestId =
  | "academic-projects"
  | "personal-projects"
  | "publications"
  | "technical-skills"
  | "ideas-and-proposals";

export type ChestPlacement = Readonly<{
  id: ChestId;
  label: string;
  kind: "single" | "double";
  slots: 6 | 12;
  position: [number, number, number];
  modelYaw: number;
  halfWidth: number;
  halfDepth: number;
}>;

export const FIRST_DOUBLE_CHEST: readonly [number, number, number] = [
  1.48, -4.75, -15.17,
];
export const INITIAL_ROW_YAW_DEGREES = 0; // 180-degree correction confirmed in browser
const BETWEEN_CHESTS = 0.2; // visible gap between the models

const CATEGORIES = [
  { id: "academic-projects", label: "Academic Projects", kind: "double", slots: 12, width: 2.0013, depth: 1.0007 },
  { id: "personal-projects", label: "Personal Projects", kind: "single", slots: 6, width: 1.0, depth: 0.913 },
  { id: "publications", label: "Publications", kind: "single", slots: 6, width: 1.0, depth: 0.913 },
  { id: "technical-skills", label: "Technical Skills", kind: "single", slots: 6, width: 1.0, depth: 0.913 },
  { id: "ideas-and-proposals", label: "Ideas & Proposals", kind: "single", slots: 6, width: 1.0, depth: 0.913 },
] as const;

// Side is independent of the chest fronts. The first double chest stays anchored.
export function makeChestPlacements(
  rowYawDegrees: number,
  side: 1 | -1 = -1
): ChestPlacement[] {
  const yaw = (rowYawDegrees * Math.PI) / 180;
  // Keep the front-facing yaw independent of the direction the row extends.
  const rightX = -Math.cos(yaw);
  const rightZ = Math.sin(yaw);
  let lastWidth = 0;
  let distance = 0;

  return CATEGORIES.map((category, i) => {
    if (i > 0) distance += lastWidth / 2 + BETWEEN_CHESTS + category.width / 2;
    lastWidth = category.width;
    // Verified in the comparison lab: single chest uses -90° relative yaw.
    const modelYaw = yaw + (category.kind === "single" ? -Math.PI / 2 : 0);
    return {
      id: category.id,
      label: category.label,
      kind: category.kind,
      slots: category.slots,
      position: [
        FIRST_DOUBLE_CHEST[0] + rightX * side * distance,
        FIRST_DOUBLE_CHEST[1],
        FIRST_DOUBLE_CHEST[2] + rightZ * side * distance,
      ],
      modelYaw,
      halfWidth: category.width / 2,
      halfDepth: category.depth / 2,
    };
  });
}
