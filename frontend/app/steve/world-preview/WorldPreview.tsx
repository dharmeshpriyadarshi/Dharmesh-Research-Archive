"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { INITIAL_ROW_YAW_DEGREES, makeChestPlacements, type ChestId } from "./chestRegistry";
import { DEFAULT_SPAWN } from "./worldSpawn";
import type { SurfaceSample } from "./WorldCanvas";
import MinecraftInventory from "./MinecraftInventory";

const WorldCanvas = dynamic(() => import("./WorldCanvas"), {
  ssr: false,
  loading: () => <div role="status" className="flex h-full items-center justify-center font-mono text-sm text-neutral-300">Preparing Soulwitch&apos;s World...</div>,
});

const CHEST_PLACEMENTS = makeChestPlacements(INITIAL_ROW_YAW_DEGREES, -1);
const SPAWN_SURFACE: SurfaceSample = { world: [...DEFAULT_SPAWN.position] };
type EntrancePhase = "approach" | "jump" | "inside";

export default function WorldPreview() {
  const [phase, setPhase] = useState<EntrancePhase>("approach");
  const [advancing, setAdvancing] = useState(false);
  const [atBoundary, setAtBoundary] = useState(false);
  const [worldReady, setWorldReady] = useState(false);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [webglError, setWebglError] = useState("");
  const [openChestId, setOpenChestId] = useState<ChestId | null>(null);
  const [nearbyChestId, setNearbyChestId] = useState<ChestId | null>(null);
  const gameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldFrameRef = useRef<HTMLDivElement | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [pointerError, setPointerError] = useState("");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    // This is an isolated preview route: keep the entire viewport stationary
    // and prevent the oversized exterior Steve from creating either scrollbar.
    // Restore page scroll settings as soon as this route unmounts.
    const html = document.documentElement;
    const body = document.body;
    const old = {
      htmlX: html.style.overflowX, htmlY: html.style.overflowY,
      bodyX: body.style.overflowX, bodyY: body.style.overflowY,
    };
    window.scrollTo(0, 0);
    html.style.overflowX = "hidden";
    html.style.overflowY = "hidden";
    body.style.overflowX = "hidden";
    body.style.overflowY = "hidden";
    return () => {
      html.style.overflowX = old.htmlX;
      html.style.overflowY = old.htmlY;
      body.style.overflowX = old.bodyX;
      body.style.overflowY = old.bodyY;
    };
  }, []);

  useEffect(() => {
    try {
      const test = document.createElement("canvas");
      if (!test.getContext("webgl2")) setWebglError("This device does not support WebGL 2.");
    } catch { setWebglError("Unable to initialize WebGL."); }
  }, []);

  const requestGamePointer = useCallback(() => {
    const canvas = gameCanvasRef.current;
    if (!canvas) { setPointerError("Game renderer is not ready. Try again."); return; }
    setPointerError("");
    try {
      // Called DIRECTLY in the Space/button gesture; never in a delayed effect.
      const result = canvas.requestPointerLock();
      Promise.resolve(result).catch(() => {
        setPointerError("Browser blocked mouse capture. Click Resume Game to retry.");
      });
    } catch { setPointerError("Mouse capture is unavailable in this browser."); }
  }, []);

  const enterWorld = useCallback(() => {
    if (phaseRef.current !== "approach" || !atBoundary || !worldReady) return;
    // Browser activation occurs here, before the CSS/3D jump animation.
    requestGamePointer();
    setAdvancing(false);
    setPhase("jump");
  }, [atBoundary, worldReady, requestGamePointer]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (phaseRef.current !== "approach") return;
      if (event.target instanceof HTMLElement && event.target.closest("input,textarea,select,[contenteditable]")) return;
      if (event.code === "KeyW" || event.code === "ArrowUp") {
        event.preventDefault();
        setAdvancing(true);
      } else if (event.code === "Space" && !event.repeat) {
        if (atBoundary && worldReady) {
          event.preventDefault();
          enterWorld();
        }
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "KeyW" || event.code === "ArrowUp") setAdvancing(false);
    };
    const reset = () => setAdvancing(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", reset);
    };
  }, [atBoundary, worldReady, enterWorld]);

  useEffect(() => {
    const synchronize = () => setPointerLocked(Boolean(gameCanvasRef.current) && document.pointerLockElement === gameCanvasRef.current);
    const failure = () => setPointerError("Mouse capture failed. Click Resume Game to retry.");
    const blockWheel = (event: WheelEvent) => {
      if (gameCanvasRef.current && document.pointerLockElement === gameCanvasRef.current) event.preventDefault();
    };
    document.addEventListener("pointerlockchange", synchronize);
    document.addEventListener("pointerlockerror", failure);
    document.addEventListener("wheel", blockWheel, { passive: false });
    return () => {
      document.removeEventListener("pointerlockchange", synchronize);
      document.removeEventListener("pointerlockerror", failure);
      document.removeEventListener("wheel", blockWheel);
    };
  }, []);

  useEffect(() => {
    if (openChestId !== null && gameCanvasRef.current && document.pointerLockElement === gameCanvasRef.current) {
      document.exitPointerLock();
    }
  }, [openChestId]);

  const replay = useCallback(() => {
    if (document.pointerLockElement === gameCanvasRef.current) document.exitPointerLock();
    gameCanvasRef.current = null;
    setPointerLocked(false);
    setPointerError("");
    setOpenChestId(null);
    setNearbyChestId(null);
    setWorldReady(false);
    setAdvancing(false);
    setAtBoundary(false);
    setPhase("approach");
    setSceneVersion((old) => old + 1);
  }, []);

  const activeChest = CHEST_PLACEMENTS.find((chest) => chest.id === openChestId);
  const nearChest = CHEST_PLACEMENTS.find((chest) => chest.id === nearbyChestId);
  const inside = phase === "inside";

  return (
    <section aria-label="Soulwitch's World" className="relative w-full py-6">
      {/* The page already has a heading; don't add another above the frame. */}
      {webglError ? (
        <p role="alert" className="mx-4 border border-amber-600 p-4 text-sm text-amber-200">{webglError}</p>
      ) : (
        <div className="relative min-h-[460px] w-full lg:min-h-[520px]">
          {/* Intentionally a bounded game frame, NOT a full-page gaming canvas. */}
          <div ref={worldFrameRef} className="relative h-[65vh] min-h-[460px] w-full overflow-hidden border-2 border-neutral-500 bg-neutral-950 shadow-xl lg:min-h-[520px]">
            <WorldCanvas key={sceneVersion}
              onReady={() => setWorldReady(true)} orientation="source"
              selected={SPAWN_SURFACE} cameraMode="follow"
              chestPlacements={CHEST_PLACEMENTS}
              openChestId={openChestId} onOpenChestIdChange={setOpenChestId}
              onNearbyChestIdChange={setNearbyChestId}
              pointerLocked={pointerLocked}
              onCanvasCreated={(canvas) => { gameCanvasRef.current = canvas; }}
              gameplayEnabled={inside}
              frameRef={worldFrameRef}
              entrancePhase={phase}
              advancing={advancing}
              onBoundary={() => setAtBoundary(true)}
              onLand={() => setPhase("inside")}
            />

            {!worldReady && <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/70 font-mono text-xs text-neutral-200">Loading world geometry...</div>}

            {inside && nearChest && pointerLocked && !openChestId && (
              <div className="pointer-events-none absolute bottom-20 left-1/2 z-20 -translate-x-1/2 border border-amber-300 bg-black/90 px-4 py-3 font-mono text-xs text-amber-100">Press E — Open {nearChest.label}</div>
            )}
            {inside && activeChest && <MinecraftInventory chest={activeChest} onClose={() => setOpenChestId(null)} />}

            {inside && !pointerLocked && !openChestId && worldReady && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/25">
                <div className="pointer-events-auto max-w-[90%] border border-neutral-500 bg-black/90 p-4 text-center font-mono text-white">
                  <p className="mb-3 text-sm">Steve is in Soulwitch&apos;s World. Your mouse is free.</p>
                  <button type="button" onClick={requestGamePointer} className="min-h-11 border border-amber-300 px-4 py-2 text-sm text-amber-200 hover:bg-neutral-800">Resume Game</button>
                  <p className="mt-2 text-xs text-neutral-400">Esc frees the cursor. E opens nearby chests.</p>
                  {pointerError && <p role="alert" className="mt-2 text-xs text-red-300">{pointerError}</p>}
                </div>
              </div>
            )}
          </div>

          {!inside && (
            <div className="absolute bottom-4 left-3 z-40 w-[min(300px,50%)] font-mono text-neutral-100">
              <p className="mb-3 border border-neutral-600 bg-black/80 p-3 text-xs leading-relaxed">
                {atBoundary ? "Steve is blocked by the frame's lower edge. Press Space to jump inside." : "Press W: Steve turns around and walks toward the world."}
              </p>
              {!atBoundary ? (
                <button type="button" onClick={() => setAdvancing(true)}
                  className="min-h-11 w-full border border-neutral-500 bg-black/80 px-3 py-2 text-xs hover:bg-neutral-800">Walk toward world (W)</button>
              ) : (
                <button type="button" onClick={enterWorld} disabled={!worldReady}
                  className="min-h-11 w-full border border-amber-300 bg-black/85 px-3 py-2 text-xs text-amber-200 disabled:opacity-50">Jump into world (Space)</button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-4 font-mono text-xs text-neutral-400">
        <span>{inside ? "Mouse: look · WASD: move · Shift: sprint · Space: jump · E: chest · Esc: free cursor" : "Page mouse is free · Hold W to walk · Space to jump at the boundary"}</span>
        {inside && <button type="button" onClick={replay} className="min-h-10 border border-neutral-600 px-3 py-2 text-neutral-200 hover:bg-neutral-800">Replay entrance</button>}
      </div>
    </section>
  );
}
