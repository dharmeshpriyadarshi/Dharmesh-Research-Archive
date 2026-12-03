"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { INITIAL_ROW_YAW_DEGREES, makeChestPlacements, type ChestId } from "./chestRegistry";
import type { SurfaceSample } from "./WorldCanvas";
import MinecraftInventory from "./MinecraftInventory";

const WorldCanvas = dynamic(() => import("./WorldCanvas"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="flex h-full items-center justify-center text-sm text-neutral-300"
    >
      Preparing 3D renderer...
    </div>
  ),
});

// Browser-approved chest layout: row faces 0°, four singles on side -1.
// Keep these settings out of the visitor UI, but editable in chestRegistry.ts.
const CHEST_PLACEMENTS = makeChestPlacements(INITIAL_ROW_YAW_DEGREES, -1);

export default function WorldPreview() {
  const [entered, setEntered] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  // Production preview always uses the GLB source orientation.
  const orientation = "source" as const;
  const [surfaceSample, setSurfaceSample] =
    useState<SurfaceSample | null>(null);
  const [cameraMode, setCameraMode] =
    useState<"world" | "follow">("world");
  const chestPlacements = CHEST_PLACEMENTS;
  const [openChestId, setOpenChestId] = useState<ChestId | null>(null);
  const [nearbyChestId, setNearbyChestId] = useState<ChestId | null>(null);
  // TASK 19.1: mouse look / browser pointer capture. Escape frees the cursor.
  const gameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [pointerError, setPointerError] = useState("");

  const requestGamePointer = useCallback(() => {
    const canvas = gameCanvasRef.current;
    if (!canvas) {
      setPointerError("Game renderer not ready. Try Resume Game again.");
      return;
    }
    setPointerError("");
    try {
      // Must run synchronously from a click/Space gesture; never from an effect.
      const result = canvas.requestPointerLock();
      Promise.resolve(result).catch(() => {
        setPointerError("Mouse capture was blocked. Click Resume Game to retry.");
      });
    } catch {
      setPointerError("Mouse capture unavailable in this browser.");
    }
  }, []);

  useEffect(() => {
    const synchronize = () => {
      setPointerLocked(Boolean(gameCanvasRef.current) && document.pointerLockElement === gameCanvasRef.current);
    };
    const pointerFailure = () => setPointerError("Mouse capture failed. Click Resume Game to retry.");
    const blockWheelWhilePlaying = (event: WheelEvent) => {
      if (gameCanvasRef.current && document.pointerLockElement === gameCanvasRef.current) event.preventDefault();
    };
    document.addEventListener("pointerlockchange", synchronize);
    document.addEventListener("pointerlockerror", pointerFailure);
    document.addEventListener("wheel", blockWheelWhilePlaying, { passive: false });
    return () => {
      document.removeEventListener("pointerlockchange", synchronize);
      document.removeEventListener("pointerlockerror", pointerFailure);
      document.removeEventListener("wheel", blockWheelWhilePlaying);
    };
  }, []);

  useEffect(() => {
    // Inventory needs a free cursor; closing it does not recapture without a click.
    if (openChestId !== null && gameCanvasRef.current && document.pointerLockElement === gameCanvasRef.current) {
      document.exitPointerLock();
    }
  }, [openChestId]);
  const activeChest = chestPlacements.find((chest) => chest.id === openChestId);
  const nearChest = chestPlacements.find((chest) => chest.id === nearbyChestId);

  const onReady = useCallback(() => {
    setReady(true);
  }, []);

  function openPreview() {
    try {
      const canvas = document.createElement("canvas");
      if (!canvas.getContext("webgl2")) {
        setError("This device does not support WebGL 2.");
        return;
      }

      setError("");
      setReady(false);
      setEntered(true);
    } catch {
      setError("Unable to initialize WebGL.");
    }
  }

  return (
    <section
      aria-label="Soulwitch's World preview"
      className="overflow-hidden border border-neutral-700 bg-neutral-900"
    >
      {!entered ? (
        <div className="flex min-h-[350px] flex-col items-center justify-center gap-5 p-8 text-center">
          <h2 className="text-xl font-bold text-neutral-100">
            Explore Soulwitch&apos;s World
          </h2>

          <p className="max-w-lg text-sm text-neutral-300">
            Explore the world as Steve and discover five portfolio chests.
            Each chest opens a Minecraft-style inventory.
          </p>

          <button
            type="button"
            onClick={openPreview}
            className="min-h-11 cursor-pointer border border-neutral-400 px-5 py-3 font-mono text-sm text-white hover:bg-neutral-700"
          >
            Load Soulwitch&apos;s World
          </button>

          {error && (
            <p role="alert" className="text-sm text-amber-300">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="relative h-[65vh] min-h-[460px] w-full">
          <WorldCanvas
            onReady={onReady}
            orientation={orientation}
            onSurfaceSample={setSurfaceSample}
            selected={surfaceSample}
            cameraMode={cameraMode}
            chestPlacements={chestPlacements}
            openChestId={openChestId}
            onOpenChestIdChange={setOpenChestId}
            onNearbyChestIdChange={setNearbyChestId}
            pointerLocked={pointerLocked}
            onCanvasCreated={(canvas) => { gameCanvasRef.current = canvas; }}
          />

          <div
            role="group"
            aria-label="Explore or play"
            className="absolute left-3 top-3 z-10 flex flex-wrap gap-2 border border-neutral-500 bg-black/90 p-2"
          >
            <button
              type="button"
              aria-pressed={cameraMode === "world"}
              onClick={() => {
                if (gameCanvasRef.current && document.pointerLockElement === gameCanvasRef.current) document.exitPointerLock();
                setCameraMode("world");
                setOpenChestId(null);
              }}
              className={cameraMode === "world"
                ? "min-h-11 border border-white bg-white px-3 font-mono text-xs text-black"
                : "min-h-11 border border-neutral-500 px-3 font-mono text-xs text-white hover:bg-neutral-800 focus-visible:bg-neutral-800"}
            >
              Place Steve / World View
            </button>
            <button
              type="button"
              aria-pressed={cameraMode === "follow"}
              disabled={!surfaceSample}
              onClick={() => {
                setCameraMode("follow");
                requestGamePointer();
              }}
              className={cameraMode === "follow"
                ? "min-h-11 border border-white bg-white px-3 font-mono text-xs text-black"
                : "min-h-11 border border-neutral-500 px-3 font-mono text-xs text-white hover:bg-neutral-800 focus-visible:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"}
            >
              Play / Follow
            </button>
          </div>

          {!ready && (
            <div
              role="status"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-neutral-950/75 text-sm text-white"
            >
              Loading world geometry and textures...
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 max-w-[min(80%,520px)] bg-black/80 px-3 py-2 font-mono text-xs leading-relaxed text-white">
            {cameraMode === "world" ? (
              <span>Shift-click grass to place Steve, then select Play / Follow.</span>
            ) : (
              <span>Mouse: look | WASD / Arrows: move | Shift: sprint | Space: jump | E: chest | Esc: free cursor</span>
            )}
          </div>

          {nearChest && pointerLocked && !openChestId && cameraMode === "follow" && (
            <div className="pointer-events-none absolute bottom-20 left-1/2 z-20 -translate-x-1/2 border border-amber-300/80 bg-black/90 px-4 py-3 font-mono text-sm text-amber-200">
              Press E — Open {nearChest.label}
            </div>
          )}
          {activeChest && (
            <MinecraftInventory chest={activeChest} onClose={() => setOpenChestId(null)} />
          )}

          {cameraMode === "follow" && !pointerLocked && !openChestId && ready && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="pointer-events-auto max-w-[90%] border border-neutral-500 bg-black/90 p-4 text-center text-white">
                <p className="mb-2 font-mono text-sm">Mouse is free — Steve remains in the world.</p>
                <button type="button" onClick={requestGamePointer}
                  className="min-h-11 border border-amber-300 px-5 py-2 font-mono text-sm text-amber-200 hover:bg-neutral-800">
                  Resume Game — Capture Mouse
                </button>
                <p className="mt-2 font-mono text-xs text-neutral-400">Press Esc during gameplay to release your cursor.</p>
                {pointerError && <p role="alert" className="mt-2 text-xs text-red-300">{pointerError}</p>}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (gameCanvasRef.current && document.pointerLockElement === gameCanvasRef.current) document.exitPointerLock();
              setEntered(false);
              setReady(false);
              setCameraMode("world");
              setOpenChestId(null);
            }}
            className="absolute right-3 top-3 min-h-11 cursor-pointer border border-neutral-500 bg-black/85 px-4 font-mono text-xs text-white hover:bg-neutral-800"
          >
            Close Preview
          </button>
        </div>
      )}
    </section>
  );
}
