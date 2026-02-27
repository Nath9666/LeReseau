/* ═══════════════════════════════════════════════════════
   useForceSimulation.js — Hook d3-force pour la physique
   ═══════════════════════════════════════════════════════ */
import { useEffect, useRef, useCallback } from "react";
import {
    forceSimulation,
    forceLink,
    forceManyBody,
    forceCenter,
    forceCollide,
    forceX,
    forceY,
} from "d3-force";

/**
 * @param {Object} graphData   { nodes: [...], links: [...] }
 * @param {Object} settings    { repulsion, linkDistance, centerForce, nodeSize, ... }
 * @param {Function} onTick    appelée à chaque tick de la simulation
 * @returns {{ simRef, reheat, getNodes, getLinks }}
 */
export default function useForceSimulation(graphData, settings, onTick) {
    const simRef = useRef(null);
    const nodesRef = useRef([]);
    const linksRef = useRef([]);

    /* Créer / mettre à jour la simulation quand les données changent */
    useEffect(() => {
        // Copier les nœuds pour ne pas muter les props
        const nodeMap = new Map();
        for (const old of nodesRef.current) {
            nodeMap.set(old.id, old); // garder positions existantes
        }

        const nodes = graphData.nodes.map((n) => {
            const prev = nodeMap.get(n.id);
            return prev
                ? { ...n, x: prev.x, y: prev.y, vx: prev.vx, vy: prev.vy }
                : { ...n, x: undefined, y: undefined };
        });

        const links = graphData.links.map((l) => ({
            source: l.source,
            target: l.target,
            id: l.id,
        }));

        nodesRef.current = nodes;
        linksRef.current = links;

        const sim = forceSimulation(nodes)
            .force(
                "link",
                forceLink(links)
                    .id((d) => d.id)
                    .distance(settings.linkDistance),
            )
            .force("charge", forceManyBody().strength(-settings.repulsion))
            .force("center", forceCenter(0, 0))
            .force(
                "collide",
                forceCollide().radius((d) => (d.__radius || 4) + 2),
            )
            // Use forceX/forceY with configurable strength to pull nodes to center
            .force("x", forceX(0).strength(settings.centerForce))
            .force("y", forceY(0).strength(settings.centerForce))
            .velocityDecay(0.35)
            .alphaDecay(settings.animate ? 0 : 0.02)
            .on("tick", () => {
                onTick?.();
            });

        simRef.current = sim;

        return () => {
            sim.stop();
        };
        // On reconstruit la sim quand les données changent
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [graphData]);

    /* Mettre à jour les forces quand les settings changent (sans recréer la sim) */
    useEffect(() => {
        const sim = simRef.current;
        if (!sim) return;

        sim.force("charge")?.strength(-settings.repulsion);
        sim.force("link")?.distance(settings.linkDistance);
        // Update X/Y centering strength (forceCenter has no strength API)
        sim.force("x")?.strength(settings.centerForce);
        sim.force("y")?.strength(settings.centerForce);
        sim.alphaDecay(settings.animate ? 0 : 0.02);

        if (settings.animate) {
            sim.alpha(0.5).restart();
        } else {
            sim.alpha(0.3).restart();
        }
    }, [settings]);

    const reheat = useCallback(() => {
        simRef.current?.alpha(0.8).restart();
    }, []);

    const getNodes = useCallback(() => nodesRef.current, []);
    const getLinks = useCallback(() => linksRef.current, []);

    return { simRef, reheat, getNodes, getLinks };
}
