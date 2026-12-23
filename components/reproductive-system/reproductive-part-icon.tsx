"use client";

import type { CSSProperties } from "react";
import type { ReproductivePartId } from "@/lib/reproductive-system/data";

const TUBE_PARTS = new Set<ReproductivePartId>([
  "vas-deferens", "epididymis", "urethra", "fallopian-tubes", "fimbriae",
  "ovarian-ligament", "vagina", "cervix",
]);
const ROUND_PARTS = new Set<ReproductivePartId>([
  "testis", "ovaries", "prostate", "seminal-vesicle", "cowpers-gland", "clitoris",
]);
const PEAR_PARTS = new Set<ReproductivePartId>([
  "uterus", "bladder", "endometrium", "myometrium", "scrotum", "vulva",
]);
const FOLD_PARTS = new Set<ReproductivePartId>([
  "labia-majora", "labia-minora", "foreskin", "corpus-cavernosum", "corpus-spongiosum",
]);

export function ReproductivePartIcon({
  part,
  className = "",
  style,
}: {
  part: ReproductivePartId;
  className?: string;
  style?: CSSProperties;
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg aria-hidden="true" className={className} style={style} viewBox="0 0 72 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      {part === "penis" || part === "glans-penis" || part === "corpus-cavernosum" || part === "corpus-spongiosum" ? (
        <g {...common}>
          <path d="M12 48 44 16c5-5 13-5 17-1s4 12-1 17L28 64" transform="translate(0 -6) scale(.9)" fill="currentColor" fillOpacity=".2" strokeWidth="4" />
          <circle cx="50" cy="22" r="9" fill="currentColor" fillOpacity=".28" strokeWidth="3" />
        </g>
      ) : null}
      {!["penis", "glans-penis", "corpus-cavernosum", "corpus-spongiosum"].includes(part) && TUBE_PARTS.has(part) ? (
        <g {...common}>
          <path d="M14 46c2-16 8-27 20-27 11 0 15 8 13 17-2 7-7 12-14 12" fill="currentColor" fillOpacity=".14" strokeWidth="6" />
          <path d="M14 50c-2 5 0 8 5 9M18 48c2 5 5 7 10 7" strokeWidth="3" />
        </g>
      ) : null}
      {ROUND_PARTS.has(part) ? (
        <g {...common}>
          <ellipse cx="36" cy="32" rx="22" ry="17" fill="currentColor" fillOpacity=".22" strokeWidth="4" />
          <circle cx="29" cy="29" r="3" fill="currentColor" stroke="none" />
          <circle cx="41" cy="34" r="4" fill="currentColor" fillOpacity=".65" stroke="none" />
          <path d="M22 37c7 5 19 6 28 1" strokeWidth="2.5" />
        </g>
      ) : null}
      {PEAR_PARTS.has(part) ? (
        <g {...common}>
          <path d="M36 8c15 0 23 11 20 24-2 11-10 19-20 24-10-5-18-13-20-24C13 19 21 8 36 8Z" fill="currentColor" fillOpacity=".22" strokeWidth="4" />
          <path d="M36 16c-8 0-13 7-11 15 1 5 5 10 11 14 6-4 10-9 11-14 2-8-3-15-11-15Z" fill="currentColor" fillOpacity=".2" strokeWidth="2.5" />
        </g>
      ) : null}
      {FOLD_PARTS.has(part) ? (
        <g {...common}>
          <path d="M22 8c-10 12-11 34-1 48M36 8c-10 12-11 34-1 48M50 8c-10 12-11 34-1 48" fill="currentColor" fillOpacity=".12" strokeWidth="4.5" />
          <path d="M27 17c8-4 18-4 27 0" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "urethral-opening" ? (
        <g {...common}>
          <ellipse cx="36" cy="32" rx="22" ry="18" fill="currentColor" fillOpacity=".2" strokeWidth="4" />
          <circle cx="36" cy="32" r="5" fill="currentColor" stroke="none" />
        </g>
      ) : null}
    </svg>
  );
}
