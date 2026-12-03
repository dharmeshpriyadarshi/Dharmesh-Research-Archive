"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import PixelText from "./PixelText";
import MinecraftMapViewer from "./MinecraftMapViewer";
import type { ChestPlacement } from "./chestRegistry";
import { PORTFOLIO_ITEMS, type InventoryMotif, type PortfolioItem } from "./portfolioInventoryData";

type Props = {
  chest: ChestPlacement;
  onClose: () => void;
};

const RECESSED_SLOT = {
  boxShadow: "inset 3px 3px #373737, inset -3px -3px #ffffff",
};

// Tiny original pixel-art symbols; no external images or asset downloads.
const SYMBOLS: Record<InventoryMotif, readonly string[]> = {
  book: [
    ".........", ".KK...KK.", ".KWWW.WWK", ".KWWW.WWK", ".KWWW.WWK",
    ".KWWW.WWK", ".KWWW.WWK", ".KKK.KKKK", "....K....",
  ],
  map: [
    ".........", ".TTTTTTT.", ".TGGTTUT.", ".TGGUTUT.", ".TTUTGGT.",
    ".TUTGUGT.", ".TTTTTTT.", ".BBBBBBB.", ".........",
  ],
  gem: [
    ".........", "...UUU...", "..UPPPU..", ".UPWWPPU.", ".UPWWPPU.",
    "..UPPPU..", "...UUU...", ".........", ".........",
  ],
  scroll: [
    ".........", "..BBBBB..", ".BTTTTTB.", ".BTKTTTB.", ".BTTKTTB.",
    ".BTKTTTB.", ".BTTTTTB.", "..BBBBB..", ".........",
  ],
  tool: [
    ".........", "..KKK....", "..KSSK...", "...KS....", "....B....",
    ".....B...", "......B..", ".......B.", ".........",
  ],
  star: [
    ".........", "....Y....", "....Y....", ".YYYYYYY.", "..YYYYY..",
    "...YYY...", "..YY.YY..", ".Y.....Y.", ".........",
  ],
};

const COLORS: Record<string, string> = {
  K: "#302824", W: "#f0e8c7", B: "#79502d", T: "#d6b27c",
  G: "#558a50", U: "#638dc4", P: "#a49ad0", S: "#aab3bd", Y: "#e0bd54",
};

function InventoryIcon({ motif }: { motif: InventoryMotif }) {
  const pixels = SYMBOLS[motif];
  return (
    <svg viewBox="0 0 9 9" width="38" height="38" aria-hidden="true"
      style={{ maxWidth: "75%", maxHeight: "75%", imageRendering: "pixelated" }}
      shapeRendering="crispEdges">
      {pixels.flatMap((row, y) => Array.from(row, (color, x) =>
        color === "." ? null : (
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[color]} />
        )).filter((rect) => rect !== null))}
    </svg>
  );
}

// The lower Inventory and hotbar are deliberately decorative. Only upper slots
// are linked to portfolio data; empty slots must remain visibly empty.
function EmptySlot({ description }: { description: string }) {
  return (
    <div role="img" aria-label={description} title="Empty slot"
      className="aspect-square min-w-0 bg-[#8b8b8b] transition-colors hover:bg-[#a1a1a1]"
      style={RECESSED_SLOT} />
  );
}

function OccupiedSlot({ item, selected, onSelect }: {
  item: PortfolioItem;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button type="button" onClick={onSelect}
      aria-label={`Inspect ${item.title} — ${item.status}`}
      aria-pressed={selected}
      title={`${item.title} — ${item.status}`}
      className={`aspect-square min-w-0 flex items-center justify-center bg-[#8b8b8b] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#292929] focus-visible:outline-offset-[-5px] ${selected ? "ring-2 ring-inset ring-[#ebca6b]" : "hover:bg-[#a4a4a4]"}`}
      style={RECESSED_SLOT}>
      <InventoryIcon motif={item.motif} />
    </button>
  );
}

export default function MinecraftInventory({ chest, onClose }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const items = PORTFOLIO_ITEMS[chest.id];
  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  useEffect(() => { setSelectedId(null); }, [chest.id]);
  useEffect(() => { closeRef.current?.focus(); }, [chest.id]);

  if (items.length > chest.slots) {
    throw new Error(`The ${chest.label} catalog exceeds its ${chest.slots}-slot capacity.`);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`${chest.label} chest inventory`}
      className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/75 p-3 sm:p-5">
      <div className="w-full max-w-[470px] overflow-y-auto p-4 text-[#373737] sm:p-5"
        style={{ background: "#c6c6c6", border: "4px solid", borderColor: "#f6f6f6 #555555 #555555 #f6f6f6", boxShadow: "0 8px 26px #0009", maxHeight: "95%" }}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0" aria-label={`${chest.kind === "double" ? "Large Chest" : "Chest"}: ${chest.label}`}>
            <PixelText text={chest.kind === "double" ? "Large Chest" : "Chest"} unit={3} />
            <div className="mt-2"><PixelText text={chest.label} unit={1.5} color="#535353" /></div>
          </div>
          <button ref={closeRef} type="button" aria-label="Close chest inventory" onClick={onClose}
            className="shrink-0 bg-[#c6c6c6] px-3 py-2 hover:bg-[#e1e1e1] focus-visible:outline-2 focus-visible:outline-black"
            style={{ border: "2px solid", borderColor: "#f4f4f4 #555555 #555555 #f4f4f4" }}>
            <PixelText text="X" unit={2} />
          </button>
        </div>

        <div role="group" aria-label={`${chest.slots} ${chest.label} item slots`}
          className="grid grid-cols-6 gap-[3px]">
          {Array.from({ length: chest.slots }, (_, i) => {
            const item = items[i];
            return item ? (
              <OccupiedSlot key={item.id} item={item}
                selected={selectedItem?.id === item.id}
                onSelect={() => setSelectedId(item.id)} />
            ) : (
              <EmptySlot key={`empty-${i}`} description={`Empty ${chest.label} item slot ${i + 1} of ${chest.slots}`} />
            );
          })}
        </div>

        <div className="mb-2 mt-5" aria-label="Inventory"><PixelText text="Inventory" unit={2.5} /></div>
        <div role="group" aria-label="Decorative player inventory slots" className="grid grid-cols-6 gap-[3px]">
          {Array.from({ length: 6 }, (_, i) => (
            <EmptySlot key={i} description={`Empty player inventory slot ${i + 1}`} />
          ))}
        </div>

        <div role="group" aria-label="Decorative hotbar slots" className="mt-3 grid grid-cols-6 gap-[3px]">
          {Array.from({ length: 6 }, (_, i) => (
            <EmptySlot key={i} description={`Empty hotbar slot ${i + 1}`} />
          ))}
        </div>
        <p className="mt-3 font-mono text-[10px] text-[#595959]">
          Select a filled upper slot to open its research map. Empty slots remain reserved.
        </p>
      </div>
      {selectedItem && <MinecraftMapViewer item={selectedItem} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
