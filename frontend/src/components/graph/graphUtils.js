/* ═══════════════════════════════════════════════════════
   graphUtils.js — Fonctions utilitaires pour le graphe
   ═══════════════════════════════════════════════════════ */

/**
 * Union-Find : détecte les composantes connexes (familles de parrainage)
 * et attribue une couleur unique à chaque famille.
 */
export function computeFamilyColors(nodes, links) {
    const parent = {};
    const rank = {};

    for (const n of nodes) {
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

    for (const l of links) {
        union(l.source, l.target);
    }

    const roots = [...new Set(nodes.map((n) => find(n.id)))];
    const count = Math.max(1, roots.length);
    const startHue = Math.floor(Math.random() * 360);

    const compMap = {};
    roots.forEach((r, i) => {
        compMap[r] = hslToHex((startHue + (i * 360) / count) % 360, 58, 58);
    });

    const colors = {};
    for (const n of nodes) {
        colors[n.id] = compMap[find(n.id)] || "#7f8c8d";
    }
    return colors;
}

/**
 * Compte le nombre de filliots (liens sortants) de chaque nœud.
 */
export function computeFilliotCounts(links) {
    const counts = {};
    for (const l of links) {
        const sid = typeof l.source === "object" ? l.source.id : l.source;
        counts[sid] = (counts[sid] || 0) + 1;
    }
    return counts;
}

/**
 * Retourne l'ensemble des voisins directs d'un nœud (ids).
 */
export function getNeighborSet(nodeId, links) {
    const set = new Set();
    set.add(nodeId);
    for (const l of links) {
        const s = typeof l.source === "object" ? l.source.id : l.source;
        const t = typeof l.target === "object" ? l.target.id : l.target;
        if (s === nodeId) set.add(t);
        if (t === nodeId) set.add(s);
    }
    return set;
}

/* ─── Couleurs ─── */

export function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
        const k = (n + h / 30) % 12;
        const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * c)
            .toString(16)
            .padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

export function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

/* ─── Géométrie caméra ─── */

/**
 * Convertit des coordonnées écran (px) → coordonnées du monde (graphe),
 * en tenant compte du zoom + pan de la caméra.
 */
export function screenToWorld(sx, sy, camera) {
    return {
        x: (sx - camera.x) / camera.zoom,
        y: (sy - camera.y) / camera.zoom,
    };
}

/**
 * Convertit des coordonnées du monde → écran.
 */
export function worldToScreen(wx, wy, camera) {
    return {
        x: wx * camera.zoom + camera.x,
        y: wy * camera.zoom + camera.y,
    };
}
