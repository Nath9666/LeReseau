// palette.js — palette harmonieuse centralisée
// Exporte des couleurs utilitaires et un générateur de palette

export const ui = {
    background: "#0d1117",
    surface: "#0f1720",
    text: "#e6edf3",
    muted: "#9b9a97",
    accent: "#a78bfa",
};

// Convertit HSL -> HEX
export function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color)
            .toString(16)
            .padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

// Génère une palette harmonieuse de N couleurs (hues répartis)
export function generatePalette(
    n,
    {
        startHue = Math.floor(Math.random() * 360),
        saturation = 62,
        lightness = 48,
    } = {},
) {
    const count = Math.max(1, n);
    const palette = [];
    for (let i = 0; i < count; i++) {
        const hue = (startHue + (i * 360) / count) % 360;
        palette.push(hslToHex(hue, saturation, lightness));
    }
    return palette;
}

// Mappe des ids (ou racines) vers une couleur stable selon ordre fourni
export function assignColors(keys, opts) {
    const palette = generatePalette(keys.length, opts);
    const map = {};
    keys.forEach((k, i) => (map[k] = palette[i]));
    return map;
}

export default {
    ui,
    hslToHex,
    generatePalette,
    assignColors,
};
