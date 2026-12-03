/**
 * Task 19.2B — exact player/camera spawn captured from Soulwitch's World.
 * Coordinates belong to the current centered-preview world asset and must be
 * rechecked if the world model changes its bounds or origin.
 * Intro transition (Task 19.3/19.4) will eventually hand off to this state.
 */
export const DEFAULT_SPAWN = {
  position: [-0.092, -4.8125, -8.0092] as [number, number, number],
  playerYaw: -3.2115,
  cameraYaw: -6.3059,
  cameraPitch: 0,
} as const;
