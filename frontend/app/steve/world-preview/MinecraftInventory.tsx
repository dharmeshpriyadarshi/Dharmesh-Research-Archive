"use client";

import PixelText from "./PixelText";
import type { ChestPlacement } from "./chestRegistry";

type Props = {
  chest: ChestPlacement;
  onClose: () => void;
};

// The lower Inventory and hotbar are visual placeholders. Only the 6/12
// upper chest slots represent this portfolio category's item capacity.
function EmptySlot({ description }: { description: string }) {
  return (
    <div role="img" aria-label={description} title="Empty slot"
      className="aspect-square min-w-0 bg-[#8b8b8b] transition-colors hover:bg-[#a1a1a1]"
      style={{ boxShadow: "inset 3px 3px #373737, inset -3px -3px #ffffff" }} />
  );
}

export default function MinecraftInventory({ chest, onClose }: Props) {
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
          <button type="button" aria-label="Close chest inventory" onClick={onClose}
            className="shrink-0 bg-[#c6c6c6] px-3 py-2 hover:bg-[#e1e1e1] focus-visible:outline-2 focus-visible:outline-black"
            style={{ border: "2px solid", borderColor: "#f4f4f4 #555555 #555555 #f4f4f4" }}>
            <PixelText text="X" unit={2} />
          </button>
        </div>

        <div role="group" aria-label={`${chest.slots} ${chest.label} item slots`}
          className="grid grid-cols-6 gap-[3px]">
          {Array.from({ length: chest.slots }, (_, i) => (
            <EmptySlot key={i} description={`Empty ${chest.label} item slot ${i + 1} of ${chest.slots}`} />
          ))}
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
        <p className="mt-3 text-[10px] text-[#595959]" style={{ fontFamily: "monospace" }}>
          Portfolio items will occupy the upper slots. Press Esc to close.
        </p>
      </div>
    </div>
  );
}
