/* ═══════════════════════════════════════════════════════
   useGraphCanvas.js — Hook pour le rendu Canvas + caméra
   ═══════════════════════════════════════════════════════ */
import { useEffect, useRef, useCallback, useState } from "react";
import { screenToWorld } from "./graphUtils.js";

const MIN_ZOOM = 0.15;
const MAX_ZOOM = 10;
const CLICK_THRESHOLD = 4; // px de tolérance entre click et drag

/**
 * Gère le canvas : rendu, pan, zoom, hover, click, drag de nœuds.
 *
 * @param {Function} getNodes    () => nodes[]
 * @param {Function} getLinks    () => links[]
 * @param {Function} drawFrame   (ctx, camera, w, h, hovered, dragging) => void
 * @param {Object}   options     { onNodeClick, onNodeHover, getNodeRadius }
 */
export default function useGraphCanvas(
    getNodes,
    getLinks,
    drawFrame,
    { onNodeClick, onNodeHover, getNodeRadius, simRef },
) {
    const canvasRef = useRef(null);
    const rafRef = useRef(null);
    const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
    const sizeRef = useRef({ w: 0, h: 0 });

    /* Interaction state */
    const isPanning = useRef(false);
    const isDragging = useRef(false);
    const dragNode = useRef(null);
    const lastMouse = useRef({ x: 0, y: 0 });
    const mouseDownPos = useRef({ x: 0, y: 0 });
    const [hoveredId, setHoveredId] = useState(null);
    const hoveredRef = useRef(null);

    /* ─── Hit-test : trouver le nœud sous le curseur ─── */
    const hitTest = useCallback(
        (sx, sy) => {
            const cam = cameraRef.current;
            const { x: wx, y: wy } = screenToWorld(sx, sy, cam);
            const nodes = getNodes();
            // Parcourir depuis la fin (nœuds dessinés en dernier = au dessus)
            for (let i = nodes.length - 1; i >= 0; i--) {
                const n = nodes[i];
                const r = getNodeRadius(n) + 4; // zone élargie
                const dx = (n.x || 0) - wx;
                const dy = (n.y || 0) - wy;
                if (dx * dx + dy * dy <= r * r) return n;
            }
            return null;
        },
        [getNodes, getNodeRadius],
    );

    /* ─── Boucle de rendu ─── */
    const render = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const { w, h } = sizeRef.current;
        const dpr = window.devicePixelRatio || 1;

        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        drawFrame(
            ctx,
            cameraRef.current,
            w,
            h,
            hoveredRef.current,
            dragNode.current?.id ?? null,
        );

        rafRef.current = requestAnimationFrame(render);
    }, [drawFrame]);

    /* Démarrer/arrêter la boucle */
    useEffect(() => {
        rafRef.current = requestAnimationFrame(render);
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [render]);

    /* ─── Resize observer ─── */
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const parent = canvas.parentElement;
        const ro = new ResizeObserver((entries) => {
            for (const e of entries) {
                sizeRef.current = {
                    w: e.contentRect.width,
                    h: e.contentRect.height,
                };
                // Centrer la caméra au premier resize
                if (cameraRef.current.x === 0 && cameraRef.current.y === 0) {
                    cameraRef.current.x = e.contentRect.width / 2;
                    cameraRef.current.y = e.contentRect.height / 2;
                }
            }
        });
        ro.observe(parent);
        return () => ro.disconnect();
    }, []);

    /* ─── Événements souris ─── */
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const onWheel = (e) => {
            e.preventDefault();
            const cam = cameraRef.current;
            const rect = canvas.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
            const newZoom = Math.min(
                MAX_ZOOM,
                Math.max(MIN_ZOOM, cam.zoom * factor),
            );

            // Zoom vers le curseur
            cam.x = mx - ((mx - cam.x) * newZoom) / cam.zoom;
            cam.y = my - ((my - cam.y) * newZoom) / cam.zoom;
            cam.zoom = newZoom;
        };

        const onMouseDown = (e) => {
            if (e.button !== 0) return;
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;

            mouseDownPos.current = { x: sx, y: sy };
            lastMouse.current = { x: sx, y: sy };

            const node = hitTest(sx, sy);
            if (node) {
                isDragging.current = true;
                dragNode.current = node;
                node.fx = node.x;
                node.fy = node.y;
            } else {
                isPanning.current = true;
            }
        };

        const onMouseMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            const dx = sx - lastMouse.current.x;
            const dy = sy - lastMouse.current.y;

            if (isPanning.current) {
                cameraRef.current.x += dx;
                cameraRef.current.y += dy;
            } else if (isDragging.current && dragNode.current) {
                const cam = cameraRef.current;
                const { x: wx, y: wy } = screenToWorld(sx, sy, cam);
                dragNode.current.fx = wx;
                dragNode.current.fy = wy;
                dragNode.current.x = wx;
                dragNode.current.y = wy;
                simRef?.current?.alpha(0.3).restart();
            } else {
                // Hover
                const node = hitTest(sx, sy);
                const id = node?.id ?? null;
                if (id !== hoveredRef.current) {
                    hoveredRef.current = id;
                    setHoveredId(id);
                    onNodeHover?.(node);
                    canvas.style.cursor = node ? "pointer" : "grab";
                }
            }

            lastMouse.current = { x: sx, y: sy };
        };

        const onMouseUp = (e) => {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;

            // Détecter un click (vs drag)
            const dist = Math.hypot(
                sx - mouseDownPos.current.x,
                sy - mouseDownPos.current.y,
            );

            if (isDragging.current && dragNode.current) {
                if (dist < CLICK_THRESHOLD) {
                    // C'est un click, pas un drag
                    dragNode.current.fx = undefined;
                    dragNode.current.fy = undefined;
                    onNodeClick?.(dragNode.current);
                }
                // Si c'est un drag, garder fx/fy pour fixer le nœud
            } else if (isPanning.current && dist < CLICK_THRESHOLD) {
                // Click dans le vide → déselectionner
                onNodeClick?.(null);
            }

            isPanning.current = false;
            isDragging.current = false;
            dragNode.current = null;
        };

        const onMouseLeave = () => {
            isPanning.current = false;
            isDragging.current = false;
            dragNode.current = null;
            if (hoveredRef.current !== null) {
                hoveredRef.current = null;
                setHoveredId(null);
                onNodeHover?.(null);
            }
        };

        canvas.addEventListener("wheel", onWheel, { passive: false });
        canvas.addEventListener("mousedown", onMouseDown);
        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
        canvas.addEventListener("mouseleave", onMouseLeave);

        /* ─── Événements tactiles ─── */
        let lastPinchDist = null;

        const getTouchPos = (touch) => {
            const rect = canvas.getBoundingClientRect();
            return {
                x: touch.clientX - rect.left,
                y: touch.clientY - rect.top,
            };
        };

        const pinchDist = (touches) => {
            const a = getTouchPos(touches[0]);
            const b = getTouchPos(touches[1]);
            return Math.hypot(b.x - a.x, b.y - a.y);
        };

        const pinchMid = (touches) => {
            const a = getTouchPos(touches[0]);
            const b = getTouchPos(touches[1]);
            return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        };

        const onTouchStart = (e) => {
            e.preventDefault();
            if (e.touches.length === 1) {
                const { x: sx, y: sy } = getTouchPos(e.touches[0]);
                mouseDownPos.current = { x: sx, y: sy };
                lastMouse.current = { x: sx, y: sy };
                const node = hitTest(sx, sy);
                if (node) {
                    isDragging.current = true;
                    dragNode.current = node;
                    node.fx = node.x;
                    node.fy = node.y;
                } else {
                    isPanning.current = true;
                }
                lastPinchDist = null;
            } else if (e.touches.length === 2) {
                isPanning.current = false;
                isDragging.current = false;
                dragNode.current = null;
                lastPinchDist = pinchDist(e.touches);
            }
        };

        const onTouchMove = (e) => {
            e.preventDefault();
            if (e.touches.length === 2) {
                // Pinch-to-zoom
                const dist = pinchDist(e.touches);
                const mid = pinchMid(e.touches);
                const cam = cameraRef.current;
                if (lastPinchDist !== null) {
                    const factor = dist / lastPinchDist;
                    const newZoom = Math.min(
                        MAX_ZOOM,
                        Math.max(MIN_ZOOM, cam.zoom * factor),
                    );
                    cam.x = mid.x - ((mid.x - cam.x) * newZoom) / cam.zoom;
                    cam.y = mid.y - ((mid.y - cam.y) * newZoom) / cam.zoom;
                    cam.zoom = newZoom;
                }
                lastPinchDist = dist;
            } else if (e.touches.length === 1) {
                const { x: sx, y: sy } = getTouchPos(e.touches[0]);
                const dx = sx - lastMouse.current.x;
                const dy = sy - lastMouse.current.y;

                if (isPanning.current) {
                    cameraRef.current.x += dx;
                    cameraRef.current.y += dy;
                } else if (isDragging.current && dragNode.current) {
                    const cam = cameraRef.current;
                    const { x: wx, y: wy } = screenToWorld(sx, sy, cam);
                    dragNode.current.fx = wx;
                    dragNode.current.fy = wy;
                    dragNode.current.x = wx;
                    dragNode.current.y = wy;
                    simRef?.current?.alpha(0.3).restart();
                }
                lastMouse.current = { x: sx, y: sy };
            }
        };

        const onTouchEnd = (e) => {
            e.preventDefault();
            if (e.changedTouches.length > 0) {
                const { x: sx, y: sy } = getTouchPos(e.changedTouches[0]);
                const dist = Math.hypot(
                    sx - mouseDownPos.current.x,
                    sy - mouseDownPos.current.y,
                );
                if (isDragging.current && dragNode.current) {
                    if (dist < CLICK_THRESHOLD) {
                        dragNode.current.fx = undefined;
                        dragNode.current.fy = undefined;
                        onNodeClick?.(dragNode.current);
                    }
                } else if (isPanning.current && dist < CLICK_THRESHOLD) {
                    onNodeClick?.(null);
                }
            }
            isPanning.current = false;
            isDragging.current = false;
            dragNode.current = null;
            lastPinchDist = null;
        };

        canvas.addEventListener("touchstart", onTouchStart, { passive: false });
        canvas.addEventListener("touchmove", onTouchMove, { passive: false });
        canvas.addEventListener("touchend", onTouchEnd, { passive: false });

        return () => {
            canvas.removeEventListener("wheel", onWheel);
            canvas.removeEventListener("mousedown", onMouseDown);
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("mouseup", onMouseUp);
            canvas.removeEventListener("mouseleave", onMouseLeave);
            canvas.removeEventListener("touchstart", onTouchStart);
            canvas.removeEventListener("touchmove", onTouchMove);
            canvas.removeEventListener("touchend", onTouchEnd);
        };
    }, [hitTest, onNodeClick, onNodeHover, simRef]);

    /* ─── API publique ─── */
    const centerAt = useCallback((wx, wy, zoom) => {
        const { w, h } = sizeRef.current;
        const z = zoom ?? cameraRef.current.zoom;
        cameraRef.current = {
            x: w / 2 - wx * z,
            y: h / 2 - wy * z,
            zoom: z,
        };
    }, []);

    const zoomToFit = useCallback(
        (padding = 40) => {
            const nodes = getNodes();
            if (nodes.length === 0) return;
            const { w, h } = sizeRef.current;

            let minX = Infinity,
                maxX = -Infinity,
                minY = Infinity,
                maxY = -Infinity;
            for (const n of nodes) {
                if (n.x < minX) minX = n.x;
                if (n.x > maxX) maxX = n.x;
                if (n.y < minY) minY = n.y;
                if (n.y > maxY) maxY = n.y;
            }

            const gw = maxX - minX || 1;
            const gh = maxY - minY || 1;
            const zoom = Math.min(
                (w - padding * 2) / gw,
                (h - padding * 2) / gh,
                4,
            );
            const cx = (minX + maxX) / 2;
            const cy = (minY + maxY) / 2;

            cameraRef.current = {
                x: w / 2 - cx * zoom,
                y: h / 2 - cy * zoom,
                zoom: Math.max(MIN_ZOOM, zoom),
            };
        },
        [getNodes],
    );

    /* Auto zoom-to-fit au premier chargement */
    const hasAutoFit = useRef(false);
    useEffect(() => {
        if (hasAutoFit.current) return;
        const nodes = getNodes();
        if (nodes.length > 0 && nodes[0].x !== undefined) {
            // Attendre un peu que la simulation se stabilise
            const t = setTimeout(() => {
                zoomToFit(80);
                hasAutoFit.current = true;
            }, 600);
            return () => clearTimeout(t);
        }
    }, [getNodes, zoomToFit]);

    return { canvasRef, cameraRef, hoveredId, centerAt, zoomToFit };
}
