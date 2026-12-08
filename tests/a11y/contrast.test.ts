import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import tailwindConfig from "../../tailwind.config.js";

/** WCAG 2.1 relative luminance and contrast ratio. */
function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

const colors = tailwindConfig.theme.extend.colors;
const WHITE = "#FFFFFF";
const PAGE = colors.background.DEFAULT;

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.(tsx?|css)$/.test(name) ? [path] : [];
    });
}

// Below 4.5:1 on the light backgrounds of the app (text) or 3:1 (controls).
const LOW_CONTRAST = [
    /\btext-gray-[34]00\b/,
    /\btext-(red|green|emerald|amber|yellow|orange|lime)-(300|400|500|600)\b/,
    /\bbg-(red|green|amber|yellow|orange)-(400|500)\b[^"'`]*\btext-white\b/,
    /\bfocus(-visible)?:(ring|border)-secondary\b/,
];

// Light text on the dark headers, decorative icons, and the search field drawn over the dark hero.
const ALLOWED = [
    "src/features/home/components/HeroSection.tsx",
    "src/features/home/components/CtaBanner.tsx",
    "src/features/destinations/components/list/DestinationsHero.tsx",
    "src/features/destinations/components/list/DestinationsEmptyState.tsx",
    "src/features/checklist/components/TaskList.tsx",
];

describe("colour contrast (WCAG 2.1 AA)", () => {
    it.each(["success", "danger", "warning"] as const)("%s reaches 4.5:1 as text and under white text", (name) => {
        expect(contrast(colors[name], WHITE)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(colors[name], PAGE)).toBeGreaterThanOrEqual(4.5);
    });

    it("keeps the brand text colours readable on light backgrounds", () => {
        expect(contrast(colors.primary.DEFAULT, PAGE)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(colors.primary.light, PAGE)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(colors.secondary.DEFAULT, colors.primary.DEFAULT)).toBeGreaterThanOrEqual(4.5);
    });

    it("uses no low-contrast text class on light backgrounds", () => {
        const offenders = sourceFiles("src")
            .filter((path) => !ALLOWED.includes(path))
            .flatMap((path) =>
                readFileSync(path, "utf8")
                    .split("\n")
                    .map((line, index) => ({ path, line: index + 1, text: line }))
                    .filter(({ text }) => LOW_CONTRAST.some((pattern) => pattern.test(text))),
            )
            .map(({ path, line, text }) => `${path}:${line} ${text.trim()}`);

        expect(offenders).toEqual([]);
    });
});
