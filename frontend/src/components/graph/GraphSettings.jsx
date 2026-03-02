/* ═══════════════════════════════════════════════════════
   GraphSettings.jsx — Panneau de réglages style Obsidian
   ═══════════════════════════════════════════════════════ */
import React from "react";

const SLIDERS = [
    { key: "repulsion", label: "Répulsion", min: 0, max: 500, step: 10 },
    {
        key: "linkDistance",
        label: "Distance des liens",
        min: 10,
        max: 300,
        step: 5,
    },
    { key: "centerForce", label: "Force centrale", min: 0, max: 2, step: 0.05 },
    { key: "nodeSize", label: "Taille des nœuds", min: 2, max: 14, step: 0.5 },
    {
        key: "linkOpacity",
        label: "Opacité des liens",
        min: 0.05,
        max: 1,
        step: 0.05,
    },
    { key: "textSize", label: "Taille du texte", min: 0, max: 6, step: 0.25 },
    {
        key: "hierarchyDepth",
        label: "Profondeur hiérarchie",
        min: 1,
        max: 10,
        step: 1,
    },
];

export const DEFAULT_SETTINGS = {
    repulsion: 400,
    linkDistance: 60,
    centerForce: 0.1,
    nodeSize: 5,
    linkOpacity: 0.2,
    textSize: 2.8,
    hierarchyDepth: 1,
    showArrows: true,
    animate: false,
};

export default function GraphSettings({
    settings,
    onChange,
    visible,
    onToggle,
}) {
    if (!visible) {
        return (
            <button
                className="graph-settings-toggle"
                onClick={onToggle}
                title="Paramètres"
            >
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.32 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
            </button>
        );
    }

    return (
        <div className="graph-settings-panel">
            <div className="graph-settings-header">
                <span>Paramètres du graphe</span>
                <button className="graph-settings-close" onClick={onToggle}>
                    ✕
                </button>
            </div>

            {SLIDERS.map(({ key, label, min, max, step }) => (
                <div className="graph-settings-row" key={key}>
                    <label className="graph-settings-label">{label}</label>
                    <div className="graph-settings-slider-row">
                        <input
                            type="range"
                            className="graph-settings-slider"
                            min={min}
                            max={max}
                            step={step}
                            value={settings[key]}
                            onChange={(e) =>
                                onChange({
                                    ...settings,
                                    [key]: parseFloat(e.target.value),
                                })
                            }
                        />
                        <span className="graph-settings-value">
                            {settings[key]}
                        </span>
                    </div>
                </div>
            ))}

            <div className="graph-settings-row">
                <label className="graph-settings-label">Flèches</label>
                <label className="graph-settings-checkbox">
                    <input
                        type="checkbox"
                        checked={settings.showArrows}
                        onChange={(e) =>
                            onChange({
                                ...settings,
                                showArrows: e.target.checked,
                            })
                        }
                    />
                    <span>Afficher les flèches</span>
                </label>
            </div>

            <div className="graph-settings-row">
                <label className="graph-settings-label">Animation</label>
                <label className="graph-settings-checkbox">
                    <input
                        type="checkbox"
                        checked={settings.animate}
                        onChange={(e) =>
                            onChange({ ...settings, animate: e.target.checked })
                        }
                    />
                    <span>Simulation continue</span>
                </label>
            </div>

            {/* Légende couleurs hiérarchie */}
            <div className="graph-settings-row">
                <label className="graph-settings-label">
                    Légende sélection
                </label>
                <div className="graph-settings-legend">
                    <div className="graph-settings-legend-item">
                        <span
                            className="graph-settings-legend-dot"
                            style={{ background: "#f59e0b" }}
                        />
                        <span>Parrains</span>
                    </div>
                    <div className="graph-settings-legend-item">
                        <span
                            className="graph-settings-legend-dot"
                            style={{ background: "#3b82f6" }}
                        />
                        <span>Filliots</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
