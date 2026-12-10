"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { select } from "d3-selection";
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { DownloadIcon, MaximizeIcon, MinusIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CARD_H, CARD_W, layoutFamily, type PlacedNode, type TreeLink, type TreeStudent } from "./layout";

interface Props {
  ecole: string;
  title: string;
  color: string;
  students: TreeStudent[];
  links: TreeLink[];
}

const path = ([p, f]: [PlacedNode, PlacedNode]) => {
  const y0 = p.y + CARD_H;
  const y1 = f.y;
  const my = (y0 + y1) / 2;
  return `M${p.x},${y0} C${p.x},${my} ${f.x},${my} ${f.x},${y1}`;
};

/** Échelle minimale du cadrage initial : en dessous, les noms deviennent illisibles. */
const MIN_READABLE_SCALE = 0.8;

export function LineageTree({ ecole, title, color, students, links }: Props) {
  const router = useRouter();
  const svgRef = useRef<SVGSVGElement>(null);
  const groupRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const layout = useMemo(() => layoutFamily(students, links), [students, links]);

  /**
   * Cadre l'arbre. Sans `all`, on ne descend pas sous une échelle lisible
   * (les noms restent lisibles) : on part alors du fondateur, en haut, et
   * on explore en glissant. « Tout voir » affiche l'arbre entier.
   */
  const fit = useCallback((all = false) => {
    const svg = svgRef.current;
    if (!svg || !zoomRef.current) return;
    const { width, height } = svg.getBoundingClientRect();
    const { x0, x1, y0, y1 } = layout.bounds;
    const pad = 32;
    const whole = Math.min(1.2, (width - pad * 2) / (x1 - x0), (height - pad * 2) / (y1 - y0));
    const k = all ? whole : Math.max(whole, Math.min(MIN_READABLE_SCALE, 1.2));
    let tx = width / 2 - ((x0 + x1) / 2) * k;
    let ty = pad - y0 * k + Math.max(0, (height - pad * 2 - (y1 - y0) * k) / 2);
    if (k > whole) {
      const root = layout.nodes.reduce((top, n) => (n.y < top.y ? n : top), layout.nodes[0]);
      if (root) tx = width / 2 - root.x * k;
      // Laisse la place au bouton « Exporter en image », en haut à droite.
      ty = 72 - y0 * k;
    }
    select(svg).call(zoomRef.current.transform, zoomIdentity.translate(tx, ty).scale(k));
  }, [layout]);

  useEffect(() => {
    const svg = svgRef.current!;
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      .on("zoom", (e) => groupRef.current?.setAttribute("transform", e.transform.toString()));
    select(svg).call(z).on("dblclick.zoom", null);
    zoomRef.current = z;
    fit();
    const ro = new ResizeObserver(() => fit());
    ro.observe(svg);
    return () => {
      ro.disconnect();
      select(svg).on(".zoom", null);
    };
  }, [fit]);

  const zoomBy = (f: number) => {
    if (svgRef.current && zoomRef.current) select(svgRef.current).call(zoomRef.current.scaleBy, f);
  };

  /** Exporte tout l'arbre en PNG, couleurs du thème courant comprises. */
  const exportPng = async () => {
    const svg = svgRef.current;
    if (!svg) return;
    try {
      const { x0, x1, y0, y1 } = layout.bounds;
      const pad = 40;
      const w = x1 - x0 + pad * 2;
      const h = y1 - y0 + pad * 2 + 40;
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("width", String(w));
      clone.setAttribute("height", String(h));
      clone.setAttribute("viewBox", `0 0 ${w} ${h}`);
      clone.querySelector("g[data-viewport]")!.setAttribute("transform", `translate(${pad - x0},${pad + 40 - y0})`);
      const css = getComputedStyle(svg);
      const vars = ["--background", "--card", "--foreground", "--muted-foreground", "--border", "--graph-link"]
        .map((v) => `${v}:${css.getPropertyValue(v).trim()};`)
        .join("");
      const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
      style.textContent = `svg{${vars}font-family:${getComputedStyle(document.body).fontFamily}}`;
      clone.prepend(style);
      const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      bg.setAttribute("width", "100%");
      bg.setAttribute("height", "100%");
      bg.setAttribute("fill", "var(--background)");
      style.after(bg);
      const heading = document.createElementNS("http://www.w3.org/2000/svg", "text");
      heading.setAttribute("x", String(pad));
      heading.setAttribute("y", "36");
      heading.setAttribute("fill", "var(--foreground)");
      heading.setAttribute("font-size", "20");
      heading.setAttribute("font-weight", "600");
      heading.textContent = title;
      bg.after(heading);

      const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = url;
      });
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const a = document.createElement("a");
      a.download = `${title.toLowerCase().replace(/\s+/g, "-")}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      toast.success("Image téléchargée.");
    } catch {
      toast.error("L’export a échoué.");
    }
  };

  return (
    <div className="relative min-h-[520px] flex-1 overflow-hidden rounded-xl border bg-graph-bg">
      <svg
        ref={svgRef}
        className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
        role="group"
        aria-label={`Arbre de la ${title}, ${students.length} élèves sur ${layout.generations} générations.`}
      >
        <g ref={groupRef} data-viewport="">
          {layout.treeLinks.map((l) => (
            <path key={`${l[0].id}-${l[1].id}`} d={path(l)} fill="none" stroke={color} strokeOpacity={0.55} strokeWidth={2} />
          ))}
          {layout.extraLinks.map((l) => (
            <path
              key={`x-${l[0].id}-${l[1].id}`}
              d={path(l)}
              fill="none"
              stroke="var(--muted-foreground)"
              strokeOpacity={0.6}
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          ))}
          {layout.nodes.map((n) => (
            <g
              key={n.id}
              transform={`translate(${n.x - CARD_W / 2},${n.y})`}
              className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--primary)] [&:hover>rect]:stroke-[var(--primary)]"
              role="link"
              tabIndex={0}
              aria-label={`${n.firstName} ${n.lastName}, promo ${n.promo}`}
              onClick={() => router.push(`/${ecole}/eleve/${n.id}`)}
              onKeyDown={(e) => e.key === "Enter" && router.push(`/${ecole}/eleve/${n.id}`)}
            >
              <rect width={CARD_W} height={CARD_H} rx={12} fill="var(--card)" stroke="var(--border)" strokeWidth={1.5} />
              <circle cx={26} cy={CARD_H / 2} r={15} fill={color} />
              <text x={26} y={CARD_H / 2 + 4} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}>
                {n.firstName.charAt(0)}
                {n.lastName.charAt(0)}
              </text>
              <text x={50} y={22} fill="var(--foreground)" fontSize={13} fontWeight={500}>
                {truncate(`${n.firstName} ${n.lastName}`, 17)}
              </text>
              <text x={50} y={39} fill="var(--muted-foreground)" fontSize={11}>
                Promo {n.promo}
              </text>
            </g>
          ))}
        </g>
      </svg>

      <div className="absolute top-3 right-3 flex gap-2">
        <Button variant="outline" size="sm" className="bg-background/90 backdrop-blur" onClick={exportPng}>
          <DownloadIcon /> Exporter en image
        </Button>
      </div>
      <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-xl border bg-background/90 shadow-sm backdrop-blur">
        <ZoomButton label="Zoomer" onClick={() => zoomBy(1.3)}>
          <PlusIcon />
        </ZoomButton>
        <ZoomButton label="Dézoomer" onClick={() => zoomBy(1 / 1.3)}>
          <MinusIcon />
        </ZoomButton>
        <ZoomButton label="Tout voir" onClick={() => fit(true)}>
          <MaximizeIcon />
        </ZoomButton>
      </div>
      {layout.extraLinks.length > 0 && (
        <p className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-background/80 px-2 py-1 text-xs text-muted-foreground backdrop-blur">
          Pointillés : second parrain
        </p>
      )}
    </div>
  );
}

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-none" aria-label={label} onClick={onClick}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  );
}

function truncate(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
