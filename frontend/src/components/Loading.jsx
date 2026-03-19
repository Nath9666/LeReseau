import React, { useEffect, useRef } from "react";

/* ─── Mini-constellation animée (Canvas) ─── */
function ConstellationCanvas({
    width = 320,
    height = 320,
    nodeCount = 18,
    linkProbability = 0.12,
    error = false,
}) {
    const canvasRef = useRef(null);
    const nodesRef = useRef([]);
    const linksRef = useRef([]);
    const rafRef = useRef(null);
    const timeRef = useRef(0);

    useEffect(() => {
        const cx = width / 2;
        const cy = height / 2;

        // Générer les nœuds (planètes / étoiles)
        const nodes = [];
        for (let i = 0; i < nodeCount; i++) {
            const angle =
                (Math.PI * 2 * i) / nodeCount + (Math.random() - 0.5) * 0.6;
            const dist =
                40 + Math.random() * (Math.min(width, height) / 2 - 60);
            nodes.push({
                x: cx + Math.cos(angle) * dist,
                y: cy + Math.sin(angle) * dist,
                r: 2 + Math.random() * 4,
                orbitSpeed:
                    (0.2 + Math.random() * 0.5) *
                    (Math.random() > 0.5 ? 1 : -1),
                orbitRadius: dist,
                baseAngle: angle,
                pulse: Math.random() * Math.PI * 2,
                hue: error ? 0 : 250 + Math.random() * 60,
            });
        }
        nodesRef.current = nodes;

        // Générer les liens (constellations)
        const links = [];
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                if (Math.random() < linkProbability) {
                    links.push({ a: i, b: j });
                }
            }
        }
        linksRef.current = links;

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [width, height, nodeCount, linkProbability, error]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const cx = width / 2;
        const cy = height / 2;

        const draw = (timestamp) => {
            timeRef.current = timestamp * 0.001;
            const t = timeRef.current;

            ctx.clearRect(0, 0, width, height);

            const nodes = nodesRef.current;
            const links = linksRef.current;

            // Mettre à jour les positions (orbite lente)
            for (const n of nodes) {
                const angle = n.baseAngle + t * n.orbitSpeed * 0.04;
                n.x = cx + Math.cos(angle) * n.orbitRadius;
                n.y = cy + Math.sin(angle) * n.orbitRadius;
            }

            // Dessiner les liens
            for (const l of links) {
                const a = nodes[l.a];
                const b = nodes[l.b];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const maxDist = 160;
                if (dist > maxDist) continue;
                const alpha = (1 - dist / maxDist) * 0.25;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.strokeStyle = error
                    ? `rgba(235, 87, 87, ${alpha})`
                    : `rgba(167, 139, 250, ${alpha})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            // Dessiner les nœuds (planètes)
            for (const n of nodes) {
                const pulse = 0.7 + 0.3 * Math.sin(t * 1.5 + n.pulse);
                const r = n.r * pulse;

                // Halo
                const gradient = ctx.createRadialGradient(
                    n.x,
                    n.y,
                    0,
                    n.x,
                    n.y,
                    r * 3,
                );
                if (error) {
                    gradient.addColorStop(
                        0,
                        `rgba(235, 87, 87, ${0.3 * pulse})`,
                    );
                    gradient.addColorStop(1, "rgba(235, 87, 87, 0)");
                } else {
                    gradient.addColorStop(
                        0,
                        `hsla(${n.hue}, 80%, 70%, ${0.3 * pulse})`,
                    );
                    gradient.addColorStop(1, `hsla(${n.hue}, 80%, 70%, 0)`);
                }
                ctx.beginPath();
                ctx.arc(n.x, n.y, r * 3, 0, Math.PI * 2);
                ctx.fillStyle = gradient;
                ctx.fill();

                // Corps
                ctx.beginPath();
                ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
                ctx.fillStyle = error
                    ? `rgba(235, 87, 87, ${0.6 + 0.4 * pulse})`
                    : `hsla(${n.hue}, 80%, 70%, ${0.6 + 0.4 * pulse})`;
                ctx.fill();
            }

            rafRef.current = requestAnimationFrame(draw);
        };

        rafRef.current = requestAnimationFrame(draw);
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [width, height, error]);

    return (
        <canvas
            ref={canvasRef}
            width={width}
            height={height}
            style={{ display: "block" }}
        />
    );
}

/* ─── Loading ─── */
const Loading = () => {
    return (
        <div className="loading-screen">
            <ConstellationCanvas />
            <div className="loading-screen-content">
                <div className="loading-orbit">
                    <div className="loading-planet" />
                    <div className="loading-ring" />
                </div>
                <span className="loading-screen-text">
                    Chargement du réseau…
                </span>
            </div>
        </div>
    );
};

/* ─── Error ─── */
export const ErrorScreen = ({ message }) => {
    return (
        <div className="loading-screen loading-screen--error">
            <ConstellationCanvas error />
            <div className="loading-screen-content">
                <div className="error-icon">
                    <svg
                        width="48"
                        height="48"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#eb5757"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="15" y1="9" x2="9" y2="15" />
                        <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                </div>
                <span
                    className="loading-screen-text"
                    style={{ color: "#eb5757" }}
                >
                    Connexion au réseau perdue
                </span>
                {message && <p className="error-detail">{message}</p>}
            </div>
        </div>
    );
};

export default Loading;
