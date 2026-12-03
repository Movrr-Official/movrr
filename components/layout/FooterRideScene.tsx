"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import styles from "./FooterRide.module.css";
import { whenIdle } from "./footerRideIdle";

/*
 * Decorative ambient scene, "rear projection" style: the cyclist pedals in
 * place on the footer divider while Rotterdam scrolls past behind them in an
 * endless, seamless loop. Three layers give depth: the pavement (bollards,
 * bike racks, MOVRR letters) at road speed; the skyline across the water
 * (Erasmusbrug, Euromast, De Rotterdam, Markthal, Cube houses, Laurenskerk,
 * Delfshaven) at 35%; and the distant port at 12%.
 *
 * - Hidden from assistive technology and non-interactive (pointer-events: none).
 * - Mounted lazily by FooterRide.tsx before the footer scrolls into view, and
 *   built in three idle-time stages (street + rider, skyline, distant port) so
 *   no single step blocks the main thread for long.
 * - Runs only while the footer is on screen. The street layers scroll as
 *   compositor-driven Web Animations (no per-frame main-thread work); the
 *   rider's pose updates at ~30 fps from the road animation's clock, and the
 *   page only wakes for those 30 updates a second.
 * - prefers-reduced-motion: a composed still with the street and MOVRR in view.
 * - Wheel and crank rotation derive from the distance the street moved; the
 *   legs use two-bone inverse kinematics so the feet stay on the pedals.
 */

// Parallax: the pavement moves at road speed, the skyline across the water
// much slower, and the distant port slowest of all.
const MID_SPEED = 0.35;
const FAR_SPEED = 0.12;
const ROAD_SPEED = 145; // px/s ≈ 12 km/h at the rider's scale (~44 px per metre)

// ------------------------------------------------------------- scenery ----

/** An SVG drawn in "street units": ground is y = h, scaled by --u in CSS. */
function Piece({ w, h, children, className }: { w: number; h: number; children: ReactNode; className?: string }) {
  return (
    <svg
      className={`${styles.piece} ${className ?? ""}`}
      viewBox={`-2 -2 ${w + 4} ${h + 2}`}
      style={{ "--w": w + 4, "--h": h + 2 } as CSSProperties}
      focusable="false"
    >
      {children}
    </svg>
  );
}

const P = styles.facade;
const L = styles.line;
const W = styles.window;

type Gable = "step" | "bell" | "neck" | "spout";
type House = { w: number; body: number; gable: number; type: Gable };

/** Many small rectangles as ONE path: fewer DOM nodes to build, style and lay out. */
const rectsPath = (r: [number, number, number, number][]) =>
  r.map(([x, y, w, h]) => `M${+x.toFixed(2)} ${+y.toFixed(2)}h${+w.toFixed(2)}v${+h.toFixed(2)}h${-w.toFixed(2)}Z`).join("");

const pts = (p: number[][]) => p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");

function gablePath({ w, body, gable, type }: House, H: number) {
  const top = H - body;
  const mirror = (left: number[][]) => [...left, ...left.slice().reverse().map(([x, y]) => [w - x, y])];
  if (type === "step") {
    const n = 3;
    const sx = (w - w * 0.22) / 2 / n;
    const sy = gable / n;
    const left: number[][] = [[0, top]];
    let x = 0;
    let y = top;
    for (let i = 0; i < n; i++) {
      y -= sy;
      left.push([x, y]);
      x += sx;
      left.push([x, y]);
    }
    return `M0 ${H} L${pts(mirror(left))} L${w} ${H}Z`;
  }
  if (type === "neck") {
    const left = [
      [0, top],
      [0, top - gable * 0.18],
      [w * 0.27, top - gable * 0.42],
      [w * 0.27, top - gable * 0.8],
      [w * 0.5, top - gable],
    ];
    const full = mirror(left);
    full.splice(left.length, 1);
    return `M0 ${H} L${pts(full)} L${w} ${H}Z`;
  }
  if (type === "bell") {
    const g = gable;
    const a = w * 0.26;
    const b = w - a;
    return `M0 ${H} L0 ${top} C0 ${top - g * 0.3} ${a} ${top - g * 0.3} ${a} ${top - g * 0.62} L${a} ${top - g * 0.78} Q${w / 2} ${top - g * 1.18} ${b} ${top - g * 0.78} L${b} ${top - g * 0.62} C${b} ${top - g * 0.3} ${w} ${top - g * 0.3} ${w} ${top} L${w} ${H}Z`;
  }
  return `M0 ${H} L0 ${top} L-1.5 ${top} L${w / 2} ${top - gable} L${w + 1.5} ${top} L${w} ${top} L${w} ${H}Z`;
}

function CanalHouse({ house }: { house: House }) {
  const { w, body, gable } = house;
  const H = body + gable;
  const ww = w * 0.2;
  const rows: number[] = [];
  for (let y = H - 26; y > H - body + 3; y -= 15) rows.push(y);
  return (
    <Piece w={w} h={H} className={styles.house}>
      <path className={P} d={gablePath(house, H)} />
      <path
        className={W}
        d={rectsPath([
          [w * 0.38, H - 12, w * 0.24, 12], // door
          ...rows.flatMap((y): [number, number, number, number][] => [
            [w * 0.2, y, ww, 9],
            [w * 0.6, y, ww, 9],
          ]),
          [w / 2 - ww / 2, H - body - gable * 0.5, ww, 7], // attic
        ])}
      />
    </Piece>
  );
}

// Delfshaven: the historic harbour with canal houses that survived the war.
const DELFSHAVEN: House[] = [
  { w: 36, body: 56, gable: 26, type: "step" },
  { w: 32, body: 64, gable: 24, type: "bell" },
  { w: 36, body: 50, gable: 24, type: "neck" },
  { w: 34, body: 70, gable: 24, type: "step" },
  { w: 28, body: 56, gable: 20, type: "spout" },
  { w: 38, body: 60, gable: 26, type: "bell" },
];

/** Pointed (lancet) window outline as a path segment; combine many into one path. */
const lancet = (x: number, y: number, h: number, w = 4) =>
  `M${x} ${y + h}V${y + w * 0.75}Q${x + w / 2} ${y - w * 0.25} ${x + w} ${y + w * 0.75}V${y + h}Z`;

/**
 * Grote of Sint-Laurenskerk: a heavy square tower with buttressed corners,
 * a tall belfry stage with paired lancets and a squat top stage, beside a
 * long Gothic nave under a steep roof.
 */
function Laurenskerk() {
  const H = 124;
  return (
    <Piece w={124} h={H}>
      {/* nave, clerestory and roof */}
      <path className={P} d={`M34 ${H}V${H - 40}H124V${H}Z`} />
      <path className={P} d={`M34 ${H - 40}L42 ${H - 62}H118L124 ${H - 40}Z`} />
      <path className={L} d={`M34 ${H - 30}H124M58 ${H}V${H - 40}M74 ${H}V${H - 40}M90 ${H}V${H - 40}M106 ${H}V${H - 40}`} />
      {/* tower: lower body, belfry, top stage */}
      <path className={P} d={`M0 ${H}V${H - 74}H36V${H}Z`} />
      <path className={P} d={`M3 ${H - 74}V${H - 104}H33V${H - 74}Z`} />
      <path className={P} d={`M8 ${H - 104}V${H - 116}H28V${H - 104}Z`} />
      <path className={L} d={`M1 ${H - 74}H35M2 ${H - 104}H34M7 ${H - 116}H29M8 ${H - 116}V${H - 120}M28 ${H - 116}V${H - 120}M18 ${H - 116}V${H - 122}`} />
      {/* corner buttresses */}
      <path className={L} d={`M3 ${H}V${H - 72}M33 ${H}V${H - 72}`} />
      {/* all windows, the clock and the door as one path */}
      <path
        className={W}
        d={[
          ...[48, 64, 80, 96, 110].map((x) => lancet(x, H - 32, 22)),
          lancet(9, H - 100, 20, 6),
          lancet(21, H - 100, 20, 6),
          lancet(15, H - 50, 20, 6),
          `M14 ${H - 64}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z`,
          `M12 ${H}V${H - 12}Q18 ${H - 19} 24 ${H - 12}V${H}Z`,
        ].join("")}
      />
    </Piece>
  );
}

/** Kubuswoningen (tilted cube houses) next to the Blaaktoren "pencil". */
function CubeHouses() {
  const H = 96;
  const cube = (c: number) => (
    <g key={c}>
      <rect className={P} x={c - 2} y={H - 24} width={4} height={24} />
      <path className={P} d={`M${c} ${H - 22}L${c + 14} ${H - 30}V${H - 46}L${c} ${H - 54}L${c - 14} ${H - 46}V${H - 30}Z`} />
      <path className={L} d={`M${c} ${H - 22}V${H - 38}L${c + 14} ${H - 46}M${c} ${H - 38}L${c - 14} ${H - 46}`} />
    </g>
  );
  return (
    <Piece w={126} h={H}>
      <path className={P} d={`M0 ${H}V${H - 62}L9 ${H - 94}L18 ${H - 62}V${H}Z`} />
      <path className={W} d={rectsPath([H - 54, H - 42, H - 30, H - 18].map((y) => [5, y, 8, 6]))} />
      {[38, 66, 94, 120].map(cube)}
    </Piece>
  );
}

/** Markthal: the horseshoe arch of the market hall. */
function Markthal() {
  const H = 52;
  return (
    <Piece w={88} h={H}>
      <path className={P} d={`M0 ${H}V${H - 30}Q0 ${H - 52} 22 ${H - 52}H66Q88 ${H - 52} 88 ${H - 30}V${H}Z`} />
      <path className={W} d={`M14 ${H}V${H - 26}Q14 ${H - 40} 28 ${H - 40}H60Q74 ${H - 40} 74 ${H - 26}V${H}Z`} />
      <path className={L} d={`M30 ${H}V${H - 39}M44 ${H}V${H - 40}M58 ${H}V${H - 39}M14 ${H - 20}H74`} />
      <path className={W} d={rectsPath([6, 18, 30, 42, 54, 66, 78].map((x) => [x, H - 47, 5, 3]))} />
    </Piece>
  );
}

/** De Rotterdam: three towers with offset upper blocks. */
function DeRotterdam() {
  const H = 126;
  const tower = (x0: number, lowH: number, shift: number, topH: number) => (
    <g key={x0}>
      <rect className={P} x={x0} y={H - lowH} width={26} height={lowH} />
      <rect className={P} x={x0 + shift} y={H - lowH - topH} width={26} height={topH} />
      <path
        className={L}
        d={Array.from({ length: Math.floor((lowH + topH) / 9) - 1 }, (_, i) => {
          const y = H - 8 - i * 9;
          const x = y < H - lowH ? x0 + shift : x0;
          return `M${x + 3} ${y}H${x + 23}`;
        }).join("")}
      />
    </g>
  );
  return (
    <Piece w={96} h={H}>
      {tower(0, 66, 4, 54)}
      {tower(34, 58, -4, 62)}
      {tower(66, 72, 4, 40)}
    </Piece>
  );
}

/**
 * Erasmusbrug, "the Swan": an asymmetric pylon whose splayed foot meets a
 * kink, above which the mast leans back; fanned forestays carry the deck and
 * two heavy backstays anchor it.
 */
function Erasmusbrug() {
  const H = 136;
  const deck = H - 8;
  const kink = { x: 64, y: H - 52 };
  const top = { x: 54, y: 4 };
  const fore = [92, 108, 124, 140, 156, 172, 188, 204];
  return (
    <Piece w={216} h={H}>
      <path className={styles.cable} d={fore.map((x, i) => `M${top.x + 3 + i * 0.6} ${top.y + 8 + i * 4}L${x} ${deck}`).join("")} />
      <path className={styles.stay} d={`M${top.x + 1} ${top.y + 8}L14 ${deck}M${top.x + 2} ${top.y + 14}L26 ${deck}`} />
      <path className={P} d={`M0 ${H}V${deck}H216V${H}Z`} />
      {/* pylon: splayed foot up to the kink, then the mast leaning back */}
      <path
        className={P}
        d={`M50 ${deck}L${kink.x - 3} ${kink.y}L${top.x} ${top.y}H${top.x + 5}L${kink.x + 4} ${kink.y}L78 ${deck}H71L${kink.x + 1} ${kink.y + 12}L57 ${deck}Z`}
      />
      <path className={L} d={`M2 ${H - 4}H214`} />
    </Piece>
  );
}

/** Euromast: slim shaft, crow's nest at roughly half height, Space Tower spire. */
function Euromast() {
  const H = 172;
  const nest = H - 92;
  return (
    <Piece w={34} h={H}>
      <path className={P} d={`M13 ${H}V${nest}H21V${H}Z`} />
      <path className={P} d={`M2 ${nest}H32V${nest - 8}Q17 ${nest - 14} 2 ${nest - 8}Z`} />
      <path className={L} d={`M4 ${nest - 4}H30`} />
      <path className={P} d={`M15 ${nest - 11}V${H - 162}H19V${nest - 11}Z`} />
      <path className={P} d={`M12 ${H - 150}H22V${H - 145}H12Z`} />
      <path className={L} d={`M17 ${H - 162}V${H - 171}`} />
    </Piece>
  );
}

// --- street furniture (near layer, roughly true scale next to the rider) ---

/** Amsterdammertje-style bollard, ~0.9 m. */
function Bollard() {
  return (
    <Piece w={10} h={28} className={styles.nearProp}>
      <path className={P} d="M1 28V7Q5 0 9 7V28Z" />
      <path className={L} d="M1 10H9M3 4.5H7" />
    </Piece>
  );
}

/** "Nietje": the inverted-U bike rack found on every Dutch street. */
function BikeRack({ n = 3 }: { n?: number }) {
  const w = n * 16 - 6;
  return (
    <Piece w={w} h={26} className={styles.nearProp}>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} className={styles.rack} d={`M${i * 16 + 1} 26V7Q${i * 16 + 1} 1 ${i * 16 + 5} 1Q${i * 16 + 9} 1 ${i * 16 + 9} 7V26`} />
      ))}
    </Piece>
  );
}

/** Street bin on a post. */
function Bin() {
  return (
    <Piece w={14} h={30} className={styles.nearProp}>
      <path className={L} d="M7 30V20" />
      <path className={P} d="M1 4H13L12 20H2Z" />
      <path className={L} d="M3 8H11" />
    </Piece>
  );
}

/**
 * Dutch park bench, long side to the road (~1.8 m): cast-iron end frames
 * with curled armrests, slatted wooden seat and backrest.
 */
function Bench() {
  const H = 38;
  return (
    <Piece w={82} h={H} className={styles.nearProp}>
      {/* backrest slats */}
      <path className={P} d="M7 4H75V8H7Z" />
      <path className={P} d="M7 11H75V15H7Z" />
      {/* seat slats */}
      <path className={P} d="M3 21H79V24H3Z" />
      <path className={L} d="M3 22.5H79" />
      {/* cast-iron end frames: rear leg up into the backrest, front leg, armrest curl */}
      {[0, 1].map((side) => {
        const m = (x: number) => (side ? 82 - x : x);
        return (
          <path
            key={side}
            className={styles.rack}
            d={`M${m(9)} ${H}L${m(8)} 24L${m(8)} 2M${m(4)} ${H}L${m(5)} 24M${m(8)} 15Q${m(2)} 14 ${m(3)} 19Q${m(4)} 21 ${m(6)} 20`}
          />
        );
      })}
    </Piece>
  );
}

const Gap = ({ w }: { w: number }) => <span className={styles.gapN} style={{ width: `${w}px` }} />;

function Lamp() {
  return (
    <Piece w={14} h={46} className={styles.prop}>
      <path className={L} d="M4 46V6Q4 2 8 2H12M12 2V5" />
      <path className={P} d="M9 5H14L13 8H10Z" />
    </Piece>
  );
}

/** Pollarded plane tree, as along the Maas boulevards. */
function Tree({ h = 40, r = 11 }: { h?: number; r?: number }) {
  return (
    <Piece w={r * 2} h={h} className={styles.prop}>
      <path className={L} d={`M${r} ${h}V${r * 1.6}M${r} ${h - 14}L${r - 4} ${h - 20}`} />
      <path className={P} d={`M${r} ${r * 2.2}C${-r * 0.2} ${r * 2.2} ${-r * 0.1} ${r * 0.9} ${r * 0.55} ${r * 0.6}C${r * 0.6} ${-r * 0.1} ${r * 1.6} ${-r * 0.1} ${r * 1.55} ${r * 0.7}C${r * 2.2} ${r * 0.9} ${r * 2.2} ${r * 2.2} ${r} ${r * 2.2}Z`} />
    </Piece>
  );
}

/**
 * Middle layer: the skyline across the water. Two copies are rendered side by
 * side; each tile is at least as wide as the road so the loop is seamless.
 */
function CityTile({ tileRef }: { tileRef?: Ref<HTMLDivElement> }) {
  return (
    <div ref={tileRef} className={styles.tile}>
      <Erasmusbrug />
      <span className={styles.sp} />
      <Tree h={36} r={10} />
      <span className={styles.sp} />
      <Euromast />
      <span className={styles.sp} />
      <DeRotterdam />
      <span className={styles.sp} />
      <Lamp />
      <span className={styles.sp} />
      <Markthal />
      <span className={styles.sp} />
      <CubeHouses />
      <span className={styles.sp} />
      <Laurenskerk />
      <span className={styles.sp} />
      <Tree />
      <span className={styles.sp} />
      <div className={styles.row} data-delfshaven="">
        {DELFSHAVEN.map((house, i) => (
          <CanalHouse key={i} house={house} />
        ))}
      </div>
      <span className={styles.sp} />
      <Tree h={38} r={11} />
      <span className={styles.sp} />
      <Tree h={34} r={9} />
      <span className={styles.fill} />
    </div>
  );
}

/**
 * Near layer: the pavement the rider is actually on, moving at road speed.
 * MOVRR stands here as roadside letters, at roughly real sign scale.
 */
function StreetTile({ tileRef }: { tileRef?: Ref<HTMLDivElement> }) {
  return (
    <div ref={tileRef} className={styles.tile}>
      <svg className={styles.letters} viewBox="0 -2 214 48" focusable="false">
        {/* outline underneath + opaque fill on top hides the glyphs' overlapping contours */}
        {[styles.lettersOutline, styles.lettersFill].map((cls) => (
          <text key={cls} className={cls} x="0" y="46">
            MOVRR
          </text>
        ))}
      </svg>
      <Gap w={90} />
      <Bollard />
      <Gap w={150} />
      <BikeRack />
      <Gap w={170} />
      <Bollard />
      <Gap w={44} />
      <Bollard />
      <Gap w={180} />
      <Bin />
      <Gap w={8} />
      <Bench />
      <Gap w={140} />
      <BikeRack n={2} />
      <span className={styles.fill} />
      <Bollard />
      <Gap w={110} />
    </div>
  );
}

// -------------------------------------------------- distant skyline layer ----

type Far =
  | { k: "tower"; w: number; h: number; cap?: "flat" | "step" | "spire" | "slant" }
  | { k: "crane"; h: number }
  | { k: "turbine"; h: number }
  | { k: "gap"; w: number };

// Hand-placed so the rhythm doesn't look procedural: city towers, then the port.
const FAR: Far[] = [
  { k: "tower", w: 18, h: 92, cap: "step" },
  { k: "tower", w: 14, h: 70 },
  { k: "gap", w: 22 },
  { k: "tower", w: 16, h: 124, cap: "spire" }, // Maastoren-ish
  { k: "tower", w: 20, h: 84, cap: "slant" }, // Willemswerf-ish
  { k: "gap", w: 30 },
  { k: "crane", h: 74 },
  { k: "gap", w: 10 },
  { k: "crane", h: 68 },
  { k: "gap", w: 40 },
  { k: "turbine", h: 96 },
  { k: "gap", w: 28 },
  { k: "tower", w: 22, h: 60 },
  { k: "tower", w: 14, h: 104, cap: "flat" },
  { k: "tower", w: 18, h: 78, cap: "step" },
  { k: "gap", w: 46 },
  { k: "turbine", h: 84 },
  { k: "gap", w: 22 },
  { k: "crane", h: 80 },
  { k: "gap", w: 36 },
  { k: "tower", w: 16, h: 66, cap: "slant" },
  { k: "tower", w: 20, h: 98 },
  { k: "gap", w: 40 },
];

function FarPiece({ item }: { item: Far }) {
  if (item.k === "gap") return <span style={{ flex: "none", width: `calc(${item.w} * var(--u))` }} />;
  if (item.k === "crane") {
    const h = item.h;
    return (
      <Piece w={56} h={h} className={styles.farPiece}>
        <path className={P} d={`M8 ${h}L14 ${h - 46}H22L28 ${h}Z`} />
        <path className={P} d={`M0 ${h - 50}H56V${h - 46}H0Z`} />
        <path className={L} d={`M18 ${h - 50}V${h - 68}L56 ${h - 50}M18 ${h - 68}L2 ${h - 50}M44 ${h - 46}V${h - 34}`} />
      </Piece>
    );
  }
  if (item.k === "turbine") {
    const h = item.h;
    const hub = { x: 20, y: 20 };
    return (
      <Piece w={40} h={h} className={styles.farPiece}>
        <path className={P} d={`M18.5 ${h}L19.4 ${hub.y}H20.6L21.5 ${h}Z`} />
        <path className={L} d={`M${hub.x} ${hub.y}L${hub.x} 1M${hub.x} ${hub.y}L${hub.x + 16} ${hub.y + 10}M${hub.x} ${hub.y}L${hub.x - 16} ${hub.y + 10}`} />
      </Piece>
    );
  }
  const { w, h, cap } = item;
  const roof =
    cap === "spire" ? `M${w / 2 - 1} 0V-10H${w / 2 + 1}V0` :
    cap === "step" ? `M3 0V-8H${w - 3}V0M6 -8V-14H${w - 6}V-8` :
    "";
  const top = cap === "slant" ? `M0 ${h}V8L${w} 0V${h}Z` : `M0 ${h}V0H${w}V${h}Z`;
  const extra = cap === "spire" ? 10 : cap === "step" ? 14 : 0;
  return (
    <Piece w={w} h={h + extra} className={styles.farPiece}>
      <g transform={`translate(0 ${extra})`}>
        <path className={P} d={top} />
        {roof && <path className={P} d={roof} />}
        {cap === "flat" && <path className={L} d={`M-1 4H${w + 1}`} />}
      </g>
    </Piece>
  );
}

function FarTile({ tileRef }: { tileRef?: Ref<HTMLDivElement> }) {
  return (
    <div ref={tileRef} className={styles.tile}>
      {FAR.map((item, i) => (
        <FarPiece key={i} item={item} />
      ))}
      <span className={styles.fill} />
    </div>
  );
}

// ---------------------------------------------------------------- rider ----

// Rider SVG coordinate system: viewBox 0 0 72 56, y = 56 is the road.
// 28-inch Dutch city-bike wheels: ~0.7 m across at this scale.
const WHEEL_R = 12.5; // + stroke 2 => the tyre's outer edge touches y = 56
const ROLL_R = WHEEL_R + 1; // rolling radius (to the outside of the tyre)
const REAR = { x: 14, y: 56 - ROLL_R };
const FRONT = { x: 57, y: 56 - ROLL_R };
const BB = { x: 32, y: 44 };
const CRANK = 5;
const HIP = { x: 27, y: 23 };
const SHOULDER = { x: 41, y: 13 };
const HAND = { x: 51.5, y: 22.6 };
const THIGH = 13.5;
const SHIN = 13.5;
const GEAR = 1.6; // wheel turns per crank turn => ~58 rpm at road speed
const RIDER_W = 80; // rendered px; constant so phones don't shrink the rider
const SCALE = RIDER_W / 72;

function knee(foot: { x: number; y: number }) {
  const dx = foot.x - HIP.x;
  const dy = foot.y - HIP.y;
  const d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.01);
  const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(THIGH * THIGH - a * a, 0));
  const ux = dx / d;
  const uy = dy / d;
  const px = HIP.x + a * ux;
  const py = HIP.y + a * uy;
  const k1 = { x: px - h * uy, y: py + h * ux };
  const k2 = { x: px + h * uy, y: py - h * ux };
  return k1.x > k2.x ? k1 : k2; // knee points forward
}

const f2 = (n: number) => n.toFixed(2);

function pose(crankDeg: number) {
  const leg = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    const p = { x: BB.x + CRANK * Math.cos(r), y: BB.y + CRANK * Math.sin(r) };
    const k = knee(p);
    return {
      crank: `M${BB.x} ${BB.y}L${f2(p.x)} ${f2(p.y)}M${f2(p.x - 2)} ${f2(p.y)}h4`,
      leg: `M${HIP.x} ${HIP.y}L${f2(k.x)} ${f2(k.y)}L${f2(p.x)} ${f2(p.y)}l2.6 0.2`,
    };
  };
  // Upper body dips slightly on each power stroke (twice per crank turn);
  // hips and hands stay put so the legs and bars are unaffected.
  const bob = 0.55 * Math.cos((2 * crankDeg * Math.PI) / 180);
  const sy = SHOULDER.y + bob;
  return {
    near: leg(crankDeg),
    far: leg(crankDeg + 180),
    torso: `M${HIP.x} ${HIP.y}L${SHOULDER.x} ${f2(sy)}`,
    arm: `M${SHOULDER.x} ${f2(sy + 0.5)}L46 ${f2(18.5 + bob * 0.5)}L${HAND.x} ${HAND.y}`,
    head: `translate(${f2(bob * 0.3)} ${f2(bob)})`,
  };
}

const STILL_CRANK = 25;
const POSE_MS = 1000 / 30;
const INITIAL = pose(STILL_CRANK);

type Parts = "nearLeg" | "farLeg" | "nearCrank" | "farCrank" | "torso" | "arm" | "head" | "spokes";
type Register = (name: Parts) => (el: SVGElement | null) => void;

/**
 * The rider geometry. Rendered twice: once as a thick ink-coloured underlay
 * (keeps the rider readable over the scenery without an SVG filter) and once
 * as the visible drawing on top.
 */
function RiderDrawing({ reg, halo }: { reg: Register; halo?: boolean }) {
  const wheel = (cx: number, cy: number) => (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={WHEEL_R} className={styles.tyre} />
      {!halo && (
        <>
          <g ref={reg("spokes")} className={styles.spokes}>
            <path d={`M${-WHEEL_R} 0H${WHEEL_R}M${-WHEEL_R / 2} ${-WHEEL_R * 0.866}L${WHEEL_R / 2} ${WHEEL_R * 0.866}M${WHEEL_R / 2} ${-WHEEL_R * 0.866}L${-WHEEL_R / 2} ${WHEEL_R * 0.866}`} />
          </g>
          <circle r={1.3} className={styles.hub} />
        </>
      )}
    </g>
  );
  return (
    <g className={halo ? styles.halo : undefined}>
      <path ref={reg("farLeg")} className={`${styles.limb} ${styles.far}`} d={INITIAL.far.leg} />
      <path ref={reg("farCrank")} className={`${styles.crank} ${styles.far}`} d={INITIAL.far.crank} />
      {wheel(REAR.x, REAR.y)}
      {wheel(FRONT.x, FRONT.y)}
      {/* chainstay, seat stay, seat tube, top tube, down tube, fork, stem */}
      <path
        className={styles.frame}
        d={`M${REAR.x} ${REAR.y}L${BB.x} ${BB.y}L28 27L${REAR.x} ${REAR.y}M28 27L51 27L52 31L${BB.x} ${BB.y}M52 31L${FRONT.x} ${FRONT.y}M51 27L50 22.5`}
      />
      <path className={styles.parts} d="M24 25.5h7M28 27v-1.5M48.5 22.5h4.5q2 0 2 2v2" />
      <circle cx={BB.x} cy={BB.y} r={3.4} className={styles.ring} />
      <path ref={reg("torso")} className={styles.body} d={INITIAL.torso} />
      <path ref={reg("arm")} className={styles.limb} d={INITIAL.arm} />
      <g ref={reg("head")} transform={INITIAL.head}>
        <circle cx={45.6} cy={8} r={4.3} className={styles.head} />
      </g>
      <path ref={reg("nearCrank")} className={styles.crank} d={INITIAL.near.crank} />
      <path ref={reg("nearLeg")} className={styles.limb} d={INITIAL.near.leg} />
    </g>
  );
}

// ---------------------------------------------------------------- scene ----

/** `urgent`: the band is about to be visible; finish building without waiting for idle time. */
export function FooterRideScene({ urgent = false }: { urgent?: boolean }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const nearTrack = useRef<HTMLDivElement>(null);
  const farTrack = useRef<HTMLDivElement>(null);
  const midTrack = useRef<HTMLDivElement>(null);
  const nearTile = useRef<HTMLDivElement>(null);
  const midTile = useRef<HTMLDivElement>(null);
  const farTile = useRef<HTMLDivElement>(null);
  const riderRef = useRef<HTMLDivElement>(null);
  const parts = useRef(new Map<Parts, Set<SVGElement>>());
  // 0: empty, 1: street + rider, 2: + skyline, 3: + distant layer (ready)
  const [stage, setStage] = useState(0);
  const ready = stage >= 3;

  useEffect(() => {
    if (stage >= 3) return;
    if (urgent) {
      // One stage per frame: done within ~3 frames, no single long task.
      const id = requestAnimationFrame(() => setStage((s) => s + 1));
      return () => cancelAnimationFrame(id);
    }
    return whenIdle(() => setStage((s) => s + 1), 150);
  }, [stage, urgent]);

  const reg: Register = (name) => (el) => {
    if (!el) return;
    const set = parts.current.get(name) ?? new Set<SVGElement>();
    set.add(el);
    parts.current.set(name, set);
  };

  useEffect(() => {
    if (!ready) return;
    const scene = sceneRef.current;
    const near = nearTrack.current;
    const mid = midTrack.current;
    const far = farTrack.current;
    const tile = nearTile.current;
    const mtile = midTile.current;
    const ftile = farTile.current;
    if (!scene || !near || !mid || !far || !tile || !mtile || !ftile) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = scene.clientWidth;
    let tileW = tile.offsetWidth || 1;
    let midW = mtile.offsetWidth || 1;
    let farW = ftile.offsetWidth || 1;
    let visible = false;
    let raf = 0;
    let timer = 0;
    let running = false;
    let lastPose = -Infinity;
    let elapsed = 0; // seconds of on-screen riding, drives the pace variation
    let lastSurge = -Infinity;
    let rate = 1;
    // Street layers scroll as compositor-driven animations ([near, mid, far]):
    // no per-frame main-thread style, layout or layer updates for the scenery.
    let anims: Animation[] = [];

    const set = (name: Parts, attr: string, value: string) =>
      parts.current.get(name)?.forEach((el) => el.setAttribute(attr, value));

    const drawPose = (crankDeg: number, wheelDeg: number) => {
      set("spokes", "transform", `rotate(${wheelDeg.toFixed(1)})`);
      const p = pose(crankDeg);
      set("nearLeg", "d", p.near.leg);
      set("farLeg", "d", p.far.leg);
      set("nearCrank", "d", p.near.crank);
      set("farCrank", "d", p.far.crank);
      set("torso", "d", p.torso);
      set("arm", "d", p.arm);
      set("head", "transform", p.head);
    };

    // Road distance travelled, read from the near layer's animation clock so
    // the wheels and pedals always match what the street is doing.
    const roadDist = () => ((Number(anims[0]?.currentTime) || 0) / 1000) * ROAD_SPEED;
    const poseForRoad = () => {
      const wheelDeg = ((roadDist() / (ROLL_R * SCALE)) * 180) / Math.PI;
      drawPose(wheelDeg / GEAR, wheelDeg);
    };

    /** (Re)create the layer animations, keeping progress and pace. */
    const buildAnimations = () => {
      const t = Number(anims[0]?.currentTime) || 0;
      anims.forEach((a) => a.cancel());
      const layer = (el: HTMLElement, w: number, speed: number) =>
        el.animate([{ transform: "translate3d(0,0,0)" }, { transform: `translate3d(${-w}px,0,0)` }], {
          duration: (w / (ROAD_SPEED * speed)) * 1000,
          iterations: Infinity,
          easing: "linear",
        });
      // All three share one clock (seconds at base road speed), so parallax
      // ratios hold however the pace varies.
      anims = [layer(near, tileW, 1), layer(mid, midW, MID_SPEED), layer(far, farW, FAR_SPEED)];
      anims.forEach((a) => {
        a.currentTime = t;
        a.playbackRate = rate;
        if (!running) a.pause();
      });
    };

    // Reduced motion: canal houses behind the rider, MOVRR just ahead of them.
    const drawStill = () => {
      anims.forEach((a) => a.cancel());
      anims = [];
      const rider = riderRef.current;
      const riderLeft = rider ? rider.offsetLeft : width * 0.26;
      const riderRight = riderLeft + RIDER_W;
      const within = (el: Element | null, t: HTMLElement) => {
        const r = el?.getBoundingClientRect();
        return r ? { left: r.left - t.getBoundingClientRect().left, width: r.width } : { left: 0, width: 0 };
      };
      const wrap = (x: number, w: number) => {
        while (x > 0) x -= w;
        return x;
      };
      const letters = within(tile.querySelector("svg." + CSS.escape(styles.letters)), tile);
      const target = Math.min(riderRight + 16, width - letters.width - 8);
      const houses = within(mtile.querySelector("[data-delfshaven]"), mtile);
      const midTarget = riderLeft + RIDER_W / 2 - houses.width * 0.6;
      const place = (el: HTMLElement, x: number) => {
        el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      };
      place(near, wrap(target - letters.left, tileW));
      place(mid, wrap(midTarget - houses.left, midW));
      place(far, 0);
      drawPose(STILL_CRANK, 0);
    };

    const redraw = () => {
      if (reduce.matches) return drawStill();
      buildAnimations();
      poseForRoad();
    };

    // Size MOVRR to the real rendered text so the letters keep Manrope's own
    // proportions. Width is set on the letters themselves, not the scene root,
    // so only the street layer re-lays out.
    let lettersRatio = 0;
    const fitLetters = () => {
      const text = scene.querySelector<SVGTextElement>("." + CSS.escape(styles.lettersOutline));
      if (!text) return false;
      const box = text.getBBox();
      const ratio = box.width / 48;
      if (!box.width || Math.abs(ratio - lettersRatio) < 0.001) return false;
      lettersRatio = ratio;
      scene.querySelectorAll<SVGSVGElement>("svg." + CSS.escape(styles.letters)).forEach((svg) => {
        svg.setAttribute("viewBox", `${box.x.toFixed(2)} -2 ${box.width.toFixed(2)} 48`);
        svg.style.width = `calc(var(--letters-h) * ${ratio.toFixed(4)})`;
      });
      return true;
    };
    fitLetters();
    document.fonts?.ready.then(() => {
      if (fitLetters()) redraw();
    });

    // Wake ~30 times a second (timeout, then the next animation frame) rather
    // than every display frame: the scenery doesn't need the main thread.
    const schedule = () => {
      timer = window.setTimeout(() => {
        raf = requestAnimationFrame(frame);
      }, POSE_MS - 8);
    };
    const frame = (now: number) => {
      raf = 0;
      if (!running) return;
      elapsed += lastPose === -Infinity ? 0 : Math.min((now - lastPose) / 1000, 0.1);
      lastPose = now;
      if (elapsed - lastSurge >= 0.25) {
        // A rider never holds a perfectly constant pace: gentle surges and eases.
        lastSurge = elapsed;
        rate = 1 + 0.06 * Math.sin(elapsed * 0.9) + 0.03 * Math.sin(elapsed * 2.3 + 1);
        anims.forEach((a) => a.updatePlaybackRate(rate));
      }
      poseForRoad();
      schedule();
    };

    const start = () => {
      if (running || reduce.matches || !visible) return;
      running = true;
      lastPose = -Infinity;
      anims.forEach((a) => a.play());
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      raf = 0;
      anims.forEach((a) => a.pause());
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(scene);

    const ro = new ResizeObserver(() => {
      const next = [scene.clientWidth, tile.offsetWidth || 1, mtile.offsetWidth || 1, ftile.offsetWidth || 1];
      if (next[0] === width && next[1] === tileW && next[2] === midW && next[3] === farW && (anims.length || reduce.matches)) return;
      [width, tileW, midW, farW] = next;
      redraw();
    });
    ro.observe(scene);
    ro.observe(tile);
    ro.observe(mtile);
    ro.observe(ftile);

    const onMotionPref = () => {
      if (reduce.matches) {
        stop();
        drawStill();
      } else {
        near.style.transform = mid.style.transform = far.style.transform = "";
        buildAnimations();
        start();
      }
    };
    reduce.addEventListener("change", onMotionPref);
    redraw();

    return () => {
      stop();
      anims.forEach((a) => a.cancel());
      io.disconnect();
      ro.disconnect();
      reduce.removeEventListener("change", onMotionPref);
    };
  }, [ready]);

  return (
    <div
      ref={sceneRef}
      className={styles.scene}
    >
      <div className={styles.viewport}>
        {stage >= 3 && (
          <div ref={farTrack} className={`${styles.track} ${styles.farTrack}`}>
            <FarTile tileRef={farTile} />
            <FarTile />
          </div>
        )}
        {stage >= 2 && (
          <div ref={midTrack} className={`${styles.track} ${styles.midTrack}`}>
            <CityTile tileRef={midTile} />
            <CityTile />
          </div>
        )}
        {stage >= 1 && (
          <div ref={nearTrack} className={styles.track}>
            <StreetTile tileRef={nearTile} />
            <StreetTile />
          </div>
        )}
      </div>

      <div ref={riderRef} className={styles.rider} hidden={stage < 1}>
        <svg viewBox="0 0 72 56" width={RIDER_W} height={RIDER_W * (56 / 72)} focusable="false">
          <RiderDrawing reg={reg} halo />
          <RiderDrawing reg={reg} />
        </svg>
      </div>
    </div>
  );
}
