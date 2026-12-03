"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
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
              onClick={() => setCameraMode("follow")}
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
              <span>WASD / Arrows: move | Shift: sprint | Space: jump | E: open chest | Esc: close inventory</span>
            )}
          </div>

          {nearChest && !openChestId && cameraMode === "follow" && (
            <div className="pointer-events-none absolute bottom-20 left-1/2 z-20 -translate-x-1/2 border border-amber-300/80 bg-black/90 px-4 py-3 font-mono text-sm text-amber-200">
              Press E — Open {nearChest.label}
            </div>
          )}
          {activeChest && (
            <MinecraftInventory chest={activeChest} onClose={() => setOpenChestId(null)} />
          )}

          <button
            type="button"
            onClick={() => {
              setEntered(false);
              setReady(false);
              setCameraMode("world");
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
