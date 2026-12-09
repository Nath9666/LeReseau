"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { select } from "d3-selection";
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from "d3-zoom";
import type { GraphLink, GraphStudent } from "./types";

interface SimNode extends SimulationNodeDatum, GraphStudent {
  r: number;
}
type SimLink = SimulationLinkDatum<SimNode>;

export interface NetworkCanvasHandle {
  /** `offsetX` : largeur masquée à droite (panneau), pour centrer dans la zone visible. */
  centerOn: (id: string, minScale?: number, offsetX?: number) => void;
  zoomBy: (factor: number) => void;
  fit: () => void;
}

interface Props {
  students: GraphStudent[];
  links: GraphLink[];
  /** Ids mis en avant ; null = tout le monde. */
  highlighted: Set<string> | null;
  selectedId: string | null;
  hoverId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  onReady?: () => void;
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Nombre stable entre 0 et 1 dérivé d'un id. */
function jitter(id: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * Graphe de force dessiné sur canvas (rapide même avec des milliers d'élèves).
 * Les familles sont attirées vers des centres distincts pour former des grappes lisibles.
 */
export const NetworkCanvas = forwardRef<NetworkCanvasHandle, Props>(function NetworkCanvas(
  { students, links, highlighted, selectedId, hoverId, onHover, onSelect, onReady },
  ref,
) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<SimNode[]>([]);
  const linksRef = useRef<SimLink[]>([]);
  const transformRef = useRef<ZoomTransform>(zoomIdentity);
  const zoomRef = useRef<ZoomBehavior<HTMLCanvasElement, unknown> | null>(null);
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const stateRef = useRef({ highlighted, selectedId, hoverId });
  stateRef.current = { highlighted, selectedId, hoverId };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = sizeRef.current;
    const t = transformRef.current;
    const { highlighted: hl, selectedId: sel, hoverId: hov } = stateRef.current;
    const css = getComputedStyle(canvas);
    const fg = css.getPropertyValue("--foreground").trim() || "#111";
    const bg = css.getPropertyValue("--graph-bg").trim() || "#fff";
    const linkColor = css.getPropertyValue("--graph-link").trim() || "rgba(128,128,128,.4)";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(t.k, t.k);

    const on = (id: string) => !hl || hl.has(id);

    // Liens
    ctx.lineCap = "round";
    for (const l of linksRef.current) {
      const s = l.source as SimNode;
      const d = l.target as SimNode;
      const active = hl && hl.has(s.id) && hl.has(d.id);
      ctx.globalAlpha = hl ? (active ? 0.9 : 0.06) : 1;
      ctx.strokeStyle = active ? d.color : linkColor;
      ctx.lineWidth = (active ? 1.6 : 1) / Math.max(t.k, 0.6);
      ctx.beginPath();
      ctx.moveTo(s.x!, s.y!);
      ctx.lineTo(d.x!, d.y!);
      ctx.stroke();
    }

    // Nœuds
    for (const n of nodesRef.current) {
      ctx.globalAlpha = on(n.id) ? 1 : 0.12;
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x!, n.y!, n.r, 0, Math.PI * 2);
      ctx.fill();
      if (n.id === sel || n.id === hov) {
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2.5 / t.k;
        ctx.strokeStyle = fg;
        ctx.beginPath();
        ctx.arc(n.x!, n.y!, n.r + 3 / t.k, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Étiquettes, dessinées à l'échelle de l'écran pour rester nettes.
    ctx.globalAlpha = 1;
    ctx.font = `500 12px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    const showAll = t.k >= 1.5;
    const placed: [number, number, number, number][] = [];
    // Les élèves mis en avant d'abord, pour qu'ils gardent leur étiquette.
    const ordered = [...nodesRef.current].sort(
      (a, b) => Number(b.id === sel || b.id === hov) - Number(a.id === sel || a.id === hov),
    );
    for (const n of ordered) {
      const focused = n.id === sel || n.id === hov || (hl !== null && hl.has(n.id) && hl.size <= 40);
      if (!(focused || (showAll && on(n.id)))) continue;
      const x = n.x! * t.k + t.x;
      const y = (n.y! + n.r) * t.k + t.y + 4;
      if (x < -50 || x > w + 50 || y < -20 || y > h + 20) continue;
      const label = `${n.firstName} ${n.lastName.charAt(0)}${n.lastName.slice(1).toLowerCase()}`;
      // Évite les étiquettes qui se chevauchent.
      const half = ctx.measureText(label).width / 2 + 2;
      const box: [number, number, number, number] = [x - half, y, x + half, y + 15];
      if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      placed.push(box);
      ctx.lineWidth = 4;
      ctx.strokeStyle = bg;
      ctx.strokeText(label, x, y);
      ctx.fillStyle = fg;
      ctx.fillText(label, x, y);
    }
  }, []);

  // Construction de la simulation quand les données changent.
  useEffect(() => {
    const filleulCount = new Map<string, number>();
    for (const l of links) filleulCount.set(l.source, (filleulCount.get(l.source) ?? 0) + 1);

    // Centres des familles en spirale (les plus grandes au centre).
    const famSizes = new Map<string, number>();
    for (const s of students) famSizes.set(s.familyId, (famSizes.get(s.familyId) ?? 0) + 1);
    const famOrder = [...famSizes.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
    const centers = new Map<string, { x: number; y: number }>();
    famOrder.forEach((id, i) => {
      const radius = 60 * Math.sqrt(i) * (famSizes.get(id)! > 1 ? 1.6 : 2.2);
      centers.set(id, { x: Math.cos(i * GOLDEN) * radius, y: Math.sin(i * GOLDEN) * radius });
    });

    const nodes: SimNode[] = students.map((s) => {
      const c = centers.get(s.familyId)!;
      return {
        ...s,
        r: 4.5 + 1.8 * Math.sqrt(filleulCount.get(s.id) ?? 0),
        // Décalage pseudo-aléatoire mais déterministe : même disposition à chaque visite.
        x: c.x + (jitter(s.id, 1) - 0.5) * 40,
        y: c.y + (jitter(s.id, 2) - 0.5) * 40,
      };
    });
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const simLinks: SimLink[] = links
      .filter((l) => byId.has(l.source) && byId.has(l.target))
      .map((l) => ({ source: byId.get(l.source)!, target: byId.get(l.target)! }));

    nodesRef.current = nodes;
    linksRef.current = simLinks;

    const sim = forceSimulation(nodes)
      .force("link", forceLink<SimNode, SimLink>(simLinks).distance(28).strength(0.9))
      .force("charge", forceManyBody<SimNode>().strength(-55).distanceMax(260))
      .force("collide", forceCollide<SimNode>().radius((n) => n.r + 2))
      .force("x", forceX<SimNode>((n) => centers.get(n.familyId)!.x).strength(0.06))
      .force("y", forceY<SimNode>((n) => centers.get(n.familyId)!.y).strength(0.06))
      .stop();

    // Disposition calculée d'un coup : le graphe ne bouge plus sous les yeux.
    sim.tick(320);
    simRef.current = sim;
    draw();
    onReady?.();

    return () => {
      sim.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, links, draw]);

  // Redessine quand la mise en avant change.
  useEffect(draw, [draw, highlighted, selectedId, hoverId]);

  // Taille, densité de pixels, zoom et changement de thème.
  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      sizeRef.current = { w: width, h: height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const z = zoom<HTMLCanvasElement, unknown>()
      .scaleExtent([0.15, 6])
      .on("zoom", (e) => {
        transformRef.current = e.transform;
        draw();
      });
    select(canvas).call(z).on("dblclick.zoom", null);
    zoomRef.current = z;

    const mo = new MutationObserver(() => requestAnimationFrame(draw));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      ro.disconnect();
      mo.disconnect();
      select(canvas).on(".zoom", null);
    };
  }, [draw]);

  const nodeAt = useCallback((clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const [gx, gy] = transformRef.current.invert([clientX - rect.left, clientY - rect.top]);
    const tolerance = 4 / transformRef.current.k;
    let best: SimNode | null = null;
    let bestDist = Infinity;
    for (const n of nodesRef.current) {
      const d = Math.hypot(n.x! - gx, n.y! - gy);
      if (d <= n.r + tolerance && d < bestDist) {
        best = n;
        bestDist = d;
      }
    }
    return best;
  }, []);

  const setTransform = useCallback((t: ZoomTransform) => {
    const canvas = canvasRef.current;
    if (canvas && zoomRef.current) select(canvas).call(zoomRef.current.transform, t);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      centerOn(id, minScale = 1.8, offsetX = 0) {
        const n = nodesRef.current.find((x) => x.id === id);
        if (!n) return;
        const { w, h } = sizeRef.current;
        const k = Math.max(transformRef.current.k, minScale);
        setTransform(zoomIdentity.translate((w - offsetX) / 2 - n.x! * k, h / 2 - n.y! * k).scale(k));
      },
      zoomBy(factor) {
        const canvas = canvasRef.current;
        if (canvas && zoomRef.current) select(canvas).call(zoomRef.current.scaleBy, factor);
      },
      fit() {
        const nodes = nodesRef.current;
        if (!nodes.length) return;
        const xs = nodes.map((n) => n.x!);
        const ys = nodes.map((n) => n.y!);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const { w, h } = sizeRef.current;
        const k = Math.min(2, 0.9 / Math.max((x1 - x0) / w, (y1 - y0) / h, 1e-3));
        setTransform(zoomIdentity.translate(w / 2 - ((x0 + x1) / 2) * k, h / 2 - ((y0 + y1) / 2) * k).scale(k));
      },
    }),
    [setTransform],
  );

  return (
    <div ref={wrapRef} className="absolute inset-0 bg-graph-bg">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Graphe des parrainages. Utilise la recherche ou le panneau pour naviguer au clavier."
        className="block touch-none"
        style={{ cursor: hoverId ? "pointer" : "grab" }}
        onPointerMove={(e) => onHover(nodeAt(e.clientX, e.clientY)?.id ?? null)}
        onPointerLeave={() => onHover(null)}
        onClick={(e) => onSelect(nodeAt(e.clientX, e.clientY)?.id ?? null)}
      />
    </div>
  );
});
