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
    getHierarchyMap,
    hexToRgba,
    PARRAIN_COLOR,
    FILLIOT_COLOR,
} from "./graph/graphUtils.js";
import { assignColors } from "../styles/palette.js";

/* ─── Couleur du fond ─── */
const BG = "#0d1117";

const Graph = forwardRef(({ graphData, selectedStudent, onNodeClick }, ref) => {
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [settingsVisible, setSettingsVisible] = useState(false);
    const [hoveredNode, setHoveredNode] = useState(null);

    /* ─── Liste triée des promos ─── */
    const promos = useMemo(() => {
        const set = new Set(
            graphData.nodes.map((n) => n.promo).filter(Boolean),
        );
        return [...set].sort();
    }, [graphData.nodes]);

    /* ─── Couleurs par promo (stable) ─── */
    const promoColorMap = useMemo(() => {
        return assignColors(promos, {
            startHue: 25,
            saturation: 62,
            lightness: 48,
        });
    }, [promos]);

    /* ─── Données filtrées (promos masquées + orphelins) ─── */
    const filteredData = useMemo(() => {
        const hidden = new Set(settings.hiddenPromos || []);
        let nodes = graphData.nodes;
        let links = graphData.links;

        // Filtrer les promos masquées
        if (hidden.size > 0) {
            const visibleIds = new Set(
                nodes.filter((n) => !hidden.has(n.promo)).map((n) => n.id),
            );
            nodes = nodes.filter((n) => visibleIds.has(n.id));
            links = links.filter((l) => {
                const s = typeof l.source === "object" ? l.source.id : l.source;
                const t = typeof l.target === "object" ? l.target.id : l.target;
                return visibleIds.has(s) && visibleIds.has(t);
            });
        }

        // Masquer les orphelins
        if (settings.hideOrphans) {
            const connected = new Set();
            for (const l of links) {
                const s = typeof l.source === "object" ? l.source.id : l.source;
                const t = typeof l.target === "object" ? l.target.id : l.target;
                connected.add(s);
                connected.add(t);
            }
            nodes = nodes.filter((n) => connected.has(n.id));
        }

        return { nodes, links };
    }, [graphData, settings.hiddenPromos, settings.hideOrphans]);

    /* ─── Couleur des nœuds ─── */
    const nodeColors = useMemo(() => {
        const colors = {};

        if (settings.colorMode === "promo") {
            for (const n of filteredData.nodes) {
                colors[n.id] = promoColorMap[n.promo] || "#7f8c8d";
            }
        } else {
            // Union-Find pour colorer par composante connexe
            const parent = {};
            const rank = {};
            for (const n of filteredData.nodes) {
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
            for (const l of filteredData.links) {
                const s = typeof l.source === "object" ? l.source.id : l.source;
                const t = typeof l.target === "object" ? l.target.id : l.target;
                union(s, t);
            }
            const roots = [
                ...new Set(filteredData.nodes.map((n) => find(n.id))),
            ];
            const compMap = assignColors(roots, {
                startHue: 25,
                saturation: 62,
                lightness: 48,
            });
            for (const n of filteredData.nodes) {
                colors[n.id] = compMap[find(n.id)] || "#7f8c8d";
            }
        }

        return colors;
    }, [filteredData, settings.colorMode, promoColorMap]);

    const filliotCounts = useMemo(
        () => computeFilliotCounts(filteredData.links),
        [filteredData.links],
    );

    const neighborSet = useMemo(
        () =>
            selectedStudent
                ? getNeighborSet(selectedStudent.id, filteredData.links)
                : null,
        [selectedStudent, filteredData.links],
    );

    const hierarchyMap = useMemo(
        () =>
            selectedStudent
                ? getHierarchyMap(
                      selectedStudent.id,
                      filteredData.links,
                      settings.hierarchyDepth,
                  )
                : null,
        [selectedStudent, filteredData.links, settings.hierarchyDepth],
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
        filteredData,
        settings,
        null,
    );

    /* Stopper le rayon sur chaque nœud (pour collide) */
    useMemo(() => {
        for (const n of filteredData.nodes) {
            n.__radius = getNodeRadius(n);
        }
    }, [filteredData.nodes, getNodeRadius]);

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

            const maxDepth = settings.hierarchyDepth;

            /* ── Liens ── */
            for (const link of links) {
                const src = link.source;
                const tgt = link.target;
                if (!src || !tgt || src.x == null || tgt.x == null) continue;

                const sId = src.id;
                const tId = tgt.id;
                const defaultColor = nodeColors[sId] || "#7f8c8d";

                let color = defaultColor;
                let alpha = settings.linkOpacity;
                let width = 0.8;

                if (selId && hierarchyMap) {
                    const sInfo = hierarchyMap[sId];
                    const tInfo = hierarchyMap[tId];
                    if (sInfo && tInfo) {
                        // Ce lien fait partie de la hiérarchie
                        const linkDepth = Math.max(sInfo.depth, tInfo.depth);
                        const depthAlpha =
                            1 -
                            (linkDepth - 1) * (0.7 / Math.max(1, maxDepth - 1));
                        // Couleur du lien selon le type du nœud le plus éloigné
                        const deeperInfo =
                            sInfo.depth >= tInfo.depth ? sInfo : tInfo;
                        if (deeperInfo.type === "parrain")
                            color = PARRAIN_COLOR;
                        else if (deeperInfo.type === "filliot")
                            color = FILLIOT_COLOR;
                        alpha = Math.max(0.15, depthAlpha) * 0.85;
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
                const isHovered = node.id === hovId;
                const hInfo = hierarchyMap ? hierarchyMap[node.id] : null;
                const inHierarchy = !!hInfo;
                const isFaded = selId && !inHierarchy;

                // Couleur selon le type hiérarchique
                let color = nodeColors[node.id] || "#7f8c8d";
                let nodeAlpha = 1;
                if (selId && hierarchyMap) {
                    if (hInfo) {
                        if (hInfo.type === "parrain") {
                            color = PARRAIN_COLOR;
                            nodeAlpha =
                                1 -
                                (hInfo.depth - 1) *
                                    (0.65 / Math.max(1, maxDepth - 1));
                            nodeAlpha = Math.max(0.2, nodeAlpha);
                        } else if (hInfo.type === "filliot") {
                            color = FILLIOT_COLOR;
                            nodeAlpha =
                                1 -
                                (hInfo.depth - 1) *
                                    (0.65 / Math.max(1, maxDepth - 1));
                            nodeAlpha = Math.max(0.2, nodeAlpha);
                        }
                        // type === 'self' → garde la couleur originale, alpha 1
                    }
                }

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
                if (isFaded) {
                    ctx.fillStyle = hexToRgba(
                        nodeColors[node.id] || "#7f8c8d",
                        0.12,
                    );
                } else {
                    ctx.fillStyle = hexToRgba(color, nodeAlpha);
                }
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
                          : inHierarchy
                            ? Math.max(0.3, nodeAlpha * 0.85)
                            : 0.65;
                    ctx.font = `${fontSize}px Inter, -apple-system, sans-serif`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "top";
                    ctx.fillStyle = `rgba(210,210,210,${alphaT})`;
                    ctx.fillText(
                        `${node.firstName} ${node.lastName}`,
                        node.x,
                        node.y + r + 2.5,
                    );
                }
            }

            ctx.restore();
        },
        [
            getNodes,
            getLinks,
            selectedStudent,
            neighborSet,
            hierarchyMap,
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
                    touchAction: "none",
                }}
            />
            <GraphSettings
                settings={settings}
                onChange={setSettings}
                visible={settingsVisible}
                onToggle={() => setSettingsVisible((v) => !v)}
                promos={promos}
                promoColors={promoColorMap}
            />
        </div>
    );
});

Graph.displayName = "Graph";
export default Graph;
