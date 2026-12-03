"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PixelText from "./PixelText";
import type { PortfolioItem } from "./portfolioInventoryData";

type BookPage = {
  label: string;
  title: string;
  paragraphs: readonly string[];
  resources?: boolean;
};

// Book pages, rather than a single long scroll, keep longer research records
// readable at normal sizes on a desktop or laptop. No content is discarded.
function splitParagraph(text: string, limit = 460): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const word of words) {
    if (current && current.length + word.length + 1 > limit) {
      chunks.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function makePages(item: PortfolioItem): BookPage[] {
  const result: BookPage[] = [];
  const addSection = (label: string, title: string, paragraphs: readonly string[]) => {
    const pieces = paragraphs.flatMap((paragraph) => splitParagraph(paragraph));
    let segment: string[] = [];
    let length = 0;
    let part = 1;
    for (const piece of pieces) {
      if (segment.length && length + piece.length > 670) {
        result.push({ label, title: part === 1 ? title : `${title} (cont.)`, paragraphs: segment });
        segment = [];
        length = 0;
        part += 1;
      }
      segment.push(piece);
      length += piece.length;
    }
    if (segment.length) {
      result.push({ label, title: part === 1 ? title : `${title} (cont.)`, paragraphs: segment });
    }
  };
  addSection("INTRODUCTION", "Overview", [item.overview]);
  for (const section of item.sections) addSection("RESEARCH NOTES", section.heading, section.paragraphs);
  if (item.tags.length || item.links.length) {
    result.push({ label: "REFERENCE SHELF", title: "Tools & Sources", paragraphs: [], resources: true });
  }
  return result;
}

const pageFace = {
  backgroundColor: "#efe2b9",
  backgroundImage: "repeating-linear-gradient(0deg, rgba(115,86,41,.035) 0px, rgba(115,86,41,.035) 2px, transparent 2px, transparent 8px)",
  boxShadow: "inset 4px 4px #fff4d3, inset -4px -4px #bfa77a",
};

const stoneButton = {
  background: "#c6c6c6",
  border: "3px solid",
  borderColor: "#f8f8f8 #555555 #555555 #f8f8f8",
  boxShadow: "inset -2px -2px #8b8b8b, inset 2px 2px #ddd",
};

function BookIcon() {
  return (
    <svg viewBox="0 0 48 48" width="88" height="88" aria-hidden="true" shapeRendering="crispEdges" className="mx-auto">
      <rect x="4" y="8" width="40" height="32" fill="#3c2818" />
      <rect x="7" y="11" width="16" height="26" fill="#f0e0ae" />
      <rect x="25" y="11" width="16" height="26" fill="#e4cf91" />
      <rect x="23" y="8" width="2" height="30" fill="#7a5531" />
      <path d="M10 15h10v2H10zm0 5h10v2H10zm0 5h10v2H10zm0 5h7v2h-7zm18-15h10v2H28zm0 5h10v2H28zm0 5h10v2H28zm0 5h7v2h-7z" fill="#957753" />
      <rect x="4" y="40" width="40" height="3" fill="#856233" />
    </svg>
  );
}

export default function MinecraftMapViewer({ item, onClose }: {
  item: PortfolioItem;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const pages = useMemo(() => makePages(item), [item]);
  const current = pages[Math.min(pageIndex, pages.length - 1)];

  useEffect(() => setPageIndex(0), [item.id]);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!mounted) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        event.stopImmediatePropagation();
        setPageIndex((index) => Math.min(index + 1, pages.length - 1));
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        event.stopImmediatePropagation();
        setPageIndex((index) => Math.max(index - 1, 0));
      } else if (event.key === "Tab") {
        const focusables = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        ) ?? []);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    // Capture Escape before chest and movement handlers. One Escape = back to chest.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [mounted, onClose, pages.length]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/90 p-2 sm:p-4"
      data-portfolio-map-dialog="true">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="soulwitch-book-title"
        className="mx-auto flex min-h-0 w-full max-w-[1080px] flex-col border-[4px] border-[#141414] bg-[#c6c6c6] text-[#30271d]"
        style={{ height: "min(795px, calc(100dvh - 24px))", boxShadow: "0 20px 0 #0008, inset 4px 4px #ffffff, inset -4px -4px #555555" }}>
        <header className="flex shrink-0 items-center justify-between gap-3 border-b-[4px] border-[#555] bg-[#c6c6c6] px-3 py-3 sm:px-5">
          <div className="min-w-0 space-y-1">
            <PixelText text="BOOK & QUILL" unit={2} />
            <p className="font-mono text-[11px] text-[#555]">Soulwitch&apos;s World / Portfolio Record</p>
          </div>
          <button type="button" ref={closeRef} onClick={onClose} aria-label="Back to chest inventory"
            className="min-h-11 shrink-0 px-4 py-2 font-mono text-xs font-bold text-[#252525] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-black"
            style={stoneButton}>Back to Chest  [Esc]</button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-[5px] bg-[#59462c] p-[5px] md:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
          <section aria-label="Book cover and item summary" className="relative flex min-h-0 flex-col overflow-y-auto p-4 sm:p-6 md:p-8"
            style={pageFace}>
            <div className="border-b-2 border-[#ac9164] pb-3 font-mono text-[10px] font-bold tracking-[.14em] text-[#6e5738]">ARCHIVE • ITEM RECORD</div>
            <div className="py-3 text-center"><BookIcon /></div>
            <div className="mb-3 flex justify-center"><PixelText text="RESEARCH ARCHIVE" unit={2} color="#5d4426" /></div>
            <h2 id="soulwitch-book-title" className="break-words text-center font-mono text-[clamp(19px,2.1vw,30px)] font-extrabold leading-tight text-[#332717]">{item.title}</h2>
            <div className="mt-4 border-y-2 border-[#b69b6e] px-2 py-3 text-center font-mono text-[13px] font-bold leading-relaxed text-[#694d31]">{item.status}</div>
            <p className="mt-5 font-mono text-[14px] leading-[1.75] text-[#3e321f]">{item.summary}</p>
            <p className="mt-auto pt-5 text-center font-mono text-[11px] text-[#786140]">Curated portfolio record • Not a live database</p>
          </section>

          <section aria-label="Book chapter" className="relative flex min-h-0 flex-col p-4 sm:p-6 md:p-8" style={pageFace}>
            <div className="shrink-0 border-b-2 border-[#ac9164] pb-3">
              <p className="font-mono text-[10px] font-bold tracking-[.14em] text-[#715b39]">{current.label}</p>
              <h3 className="mt-2 break-words font-mono text-[clamp(19px,2vw,26px)] font-extrabold leading-tight text-[#362717]">{current.title}</h3>
            </div>
            <div key={pageIndex} className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 pr-1 font-mono text-[14px] leading-[1.8] text-[#30271d] sm:text-[15px]">
              {current.paragraphs.map((paragraph, index) => <p className="mb-4" key={index}>{paragraph}</p>)}
              {current.resources && <>
                {item.tags.length > 0 && <div className="mb-6">
                  <h4 className="mb-3 text-[13px] font-extrabold uppercase">Tools & Topics</h4>
                  <div className="flex flex-wrap gap-2">{item.tags.map((tag) =>
                    <span key={tag} className="border-2 border-[#8f7751] bg-[#e2cf9d] px-2 py-1 text-[12px] leading-snug">{tag}</span>)}</div>
                </div>}
                {item.links.length > 0 && <div>
                  <h4 className="mb-3 text-[13px] font-extrabold uppercase">Project Links</h4>
                  <div className="flex flex-col items-start gap-2">{item.links.map((link) =>
                    <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"
                      className="max-w-full border-2 border-[#80653e] bg-[#d7bf88] px-3 py-2 text-[13px] font-bold underline underline-offset-2 hover:bg-[#efd9aa] focus-visible:outline-2 focus-visible:outline-[#48321b]">{link.label} ↗</a>)}</div>
                </div>}
              </>}
            </div>
            <nav aria-label="Book page controls" className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-[#ad946b] pt-3">
              <button type="button" disabled={pageIndex === 0} onClick={() => setPageIndex((index) => Math.max(0, index - 1))}
                className="min-h-11 px-4 font-mono text-[12px] font-bold disabled:cursor-not-allowed disabled:opacity-40 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-black"
                style={stoneButton}>◀ Prev</button>
              <span className="px-1 text-center font-mono text-[12px] font-bold" aria-live="polite">Page {pageIndex + 1} / {pages.length}</span>
              <button type="button" disabled={pageIndex === pages.length - 1} onClick={() => setPageIndex((index) => Math.min(pages.length - 1, index + 1))}
                className="min-h-11 px-4 font-mono text-[12px] font-bold disabled:cursor-not-allowed disabled:opacity-40 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-black"
                style={stoneButton}>Next ▶</button>
            </nav>
          </section>
        </div>
        <footer className="shrink-0 border-t-[3px] border-[#555] bg-[#b2b2b2] px-4 py-2 font-mono text-[11px] text-[#454545]">
          Turn pages with ← → or the buttons • Esc returns to chest • Click verified links to open their sources
        </footer>
      </div>
    </div>,
    document.body,
  );
}
