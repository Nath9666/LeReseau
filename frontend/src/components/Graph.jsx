/* ═══════════════════════════════════════════════════════
   Graph.jsx — Composant principal du graphe (Canvas pur)
   ═══════════════════════════════════════════════════════ */
import React, {
    useMemo,
    useState,
    useCallback,
    useImperativeHandle,
    forwardRef,
} from "react";
import useForceSimulation from "./graph/useForceSimulation.js";
import useGraphCanvas from "./graph/useGraphCanvas.js";
import GraphSettings, { DEFAULT_SETTINGS } from "./graph/GraphSettings.jsx";
import {
    computeFamilyColors,
    computeFilliotCounts,
    getNeighborSet,
    hexToRgba,
} from "./graph/graphUtils.js";
import { assignColors } from "../styles/palette.js";

/* ─── Couleur du fond ─── */
const BG = "#0d1117";

const Graph = forwardRef(({ graphData, selectedStudent, onNodeClick }, ref) => {
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [settingsVisible, setSettingsVisible] = useState(false);
    const [hoveredNode, setHoveredNode] = useState(null);

    /* ─── Données dérivées ─── */
    const nodeColors = useMemo(() => {
        // Union-Find pour récupérer les racines uniques
        const parent = {};
        const rank = {};
        for (const n of graphData.nodes) {
            parent[n.id] = n.id;
            rank[n.id] = 0;
        }
        function find(x) {
            if (parent[x] !== x) parent[x] = find(parent[x]);
            return parent[x];
        }
        function union(a, b) {
            const pa = find(a),
                pb = find(b);
            if (pa === pb) return;
            if (rank[pa] < rank[pb]) parent[pa] = pb;
            else if (rank[pa] > rank[pb]) parent[pb] = pa;
            else {
                parent[pb] = pa;
                rank[pa]++;
            }
        }
        for (const l of graphData.links) {
            const s = typeof l.source === "object" ? l.source.id : l.source;
            const t = typeof l.target === "object" ? l.target.id : l.target;
            union(s, t);
        }
        const roots = [...new Set(graphData.nodes.map((n) => find(n.id)))];

        // Générer une palette harmonieuse et l'assigner aux racines
        const compMap = assignColors(roots, {
            startHue: 25,
            saturation: 62,
            lightness: 48,
        });

        const colors = {};
        for (const n of graphData.nodes) {
            colors[n.id] = compMap[find(n.id)] || "#7f8c8d";
        }
        return colors;
    }, [graphData.nodes, graphData.links]);

    const filliotCounts = useMemo(
        () => computeFilliotCounts(graphData.links),
        [graphData.links],
    );

    const neighborSet = useMemo(
        () =>
            selectedStudent
                ? getNeighborSet(selectedStudent.id, graphData.links)
                : null,
        [selectedStudent, graphData.links],
    );

    /* ─── Rayon d'un nœud ─── */
    const getNodeRadius = useCallback(
        (node) => {
            const count = filliotCounts[node.id] || 0;
            const base = settings.nodeSize * (0.7 + count * 0.3);
            const isSelected =
                selectedStudent && node.id === selectedStudent.id;
            return isSelected ? base * 1.35 : base;
        },
        [filliotCounts, settings.nodeSize, selectedStudent],
    );

    /* ─── Simulation D3 ─── */
    const { simRef, reheat, getNodes, getLinks } = useForceSimulation(
        graphData,
        settings,
        null,
    );

    /* Stocker le rayon sur chaque nœud (pour collide) */
    useMemo(() => {
        for (const n of graphData.nodes) {
            n.__radius = getNodeRadius(n);
        }
    }, [graphData.nodes, getNodeRadius]);

    /* ─── Fonction de rendu d'une frame ─── */
    const drawFrame = useCallback(
        (ctx, camera, w, h, hovId, dragId) => {
            const nodes = getNodes();
            const links = getLinks();

            // Clear
            ctx.fillStyle = BG;
            ctx.fillRect(0, 0, w, h);

            ctx.save();
            ctx.translate(camera.x, camera.y);
            ctx.scale(camera.zoom, camera.zoom);

            const selId = selectedStudent?.id ?? null;

            /* ── Liens ── */
            for (const link of links) {
                const src = link.source;
                const tgt = link.target;
                if (!src || !tgt || src.x == null || tgt.x == null) continue;

                const sId = src.id;
                const tId = tgt.id;
                const color = nodeColors[sId] || "#7f8c8d";

                let alpha = settings.linkOpacity;
                let width = 0.8;

                if (selId) {
                    if (sId === selId || tId === selId) {
                        alpha = 0.75;
                        width = 1.8;
                    } else {
                        alpha = 0.04;
                        width = 0.3;
                    }
                }

                ctx.beginPath();
                ctx.moveTo(src.x, src.y);
                ctx.lineTo(tgt.x, tgt.y);
                ctx.strokeStyle = hexToRgba(color, alpha);
                ctx.lineWidth = width;
                ctx.stroke();

                /* Flèche */
                if (settings.showArrows && width > 0.3) {
                    const dx = tgt.x - src.x;
                    const dy = tgt.y - src.y;
                    const len = Math.sqrt(dx * dx + dy * dy);
                    if (len < 1) continue;
                    const tR = getNodeRadius(tgt);
                    const ratio = Math.max(0, (len - tR - 2) / len);
                    const ax = src.x + dx * ratio;
                    const ay = src.y + dy * ratio;
                    const angle = Math.atan2(dy, dx);
                    const arrowLen = 4;

                    ctx.beginPath();
                    ctx.moveTo(ax, ay);
                    ctx.lineTo(
                        ax - arrowLen * Math.cos(angle - 0.4),
                        ay - arrowLen * Math.sin(angle - 0.4),
                    );
                    ctx.moveTo(ax, ay);
                    ctx.lineTo(
                        ax - arrowLen * Math.cos(angle + 0.4),
                        ay - arrowLen * Math.sin(angle + 0.4),
                    );
                    ctx.strokeStyle = hexToRgba(color, alpha);
                    ctx.lineWidth = width;
                    ctx.stroke();
                }
            }

            /* ── Nœuds ── */
            for (const node of nodes) {
                if (node.x == null) continue;

                const isSelected = node.id === selId;
                const isNeighbor = neighborSet?.has(node.id);
                const isHovered = node.id === hovId;
                const isFaded = selId && !isNeighbor;

                const color = nodeColors[node.id] || "#7f8c8d";
                const r = getNodeRadius(node);

                /* Glow autour du nœud sélectionné / hover */
                if (isSelected || isHovered) {
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, r + 4, 0, Math.PI * 2);
                    ctx.fillStyle = hexToRgba(color, 0.18);
                    ctx.fill();
                }

                /* Cercle principal */
                ctx.beginPath();
                ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
                ctx.fillStyle = isFaded ? hexToRgba(color, 0.12) : color;
                ctx.fill();

                /* Bordure blanche si sélectionné */
                if (isSelected) {
                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                }

                /* Label sous le nœud */
                if (settings.textSize > 0) {
                    const fontSize = settings.textSize;
                    const alphaT = isFaded
                        ? 0.1
                        : isSelected || isHovered
                          ? 0.95
                          : 0.65;
                    ctx.font = `${fontSize}px Inter, -apple-system, sans-serif`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "top";
                    ctx.fillStyle = `rgba(210,210,210,${alphaT})`;
                    ctx.fillText(node.name, node.x, node.y + r + 2.5);
                }
            }

            ctx.restore();
        },
        [
            getNodes,
            getLinks,
            selectedStudent,
            neighborSet,
            nodeColors,
            settings,
            getNodeRadius,
        ],
    );

    /* ─── Canvas hook ─── */
    const handleNodeClick = useCallback(
        (node) => {
            onNodeClick(node);
        },
        [onNodeClick],
    );

    const { canvasRef, centerAt, zoomToFit } = useGraphCanvas(
        getNodes,
        getLinks,
        drawFrame,
        {
            onNodeClick: handleNodeClick,
            onNodeHover: (node) => setHoveredNode(node?.id ?? null),
            getNodeRadius,
            simRef,
        },
    );

    /* ─── API exposée via ref (pour App.jsx) ─── */
    useImperativeHandle(
        ref,
        () => ({
            centerAt: (wx, wy, zoom) => centerAt(wx, wy, zoom),
            zoom: () => {},
            zoomToFit: () => zoomToFit(80),
            graphData: () => ({ nodes: getNodes() }),
            findNode: (id) => getNodes().find((n) => n.id === id),
        }),
        [centerAt, zoomToFit, getNodes],
    );

    if (graphData.nodes.length === 0) return null;

    return (
        <div
            style={{
                width: "100%",
                height: "100%",
                position: "relative",
                overflow: "hidden",
            }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    width: "100%",
                    height: "100%",
                    display: "block",
                    cursor: "grab",
                }}
            />
            <GraphSettings
                settings={settings}
                onChange={setSettings}
                visible={settingsVisible}
                onToggle={() => setSettingsVisible((v) => !v)}
            />
        </div>
    );
});

Graph.displayName = "Graph";
export default Graph;
