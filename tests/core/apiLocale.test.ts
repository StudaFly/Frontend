import { describe, expect, it } from "vitest";
import { toApiLocale } from "@/core/i18n/apiLocale";

describe("toApiLocale", () => {
    it.each([
        ["fr", "fr"],
        ["fr-FR", "fr"],
        ["en", "en-GB"],
        ["en-US", "en-GB"],
        ["EN-gb", "en-GB"],
        ["es", "es"],
        ["es-ES", "es"],
        ["de", "fr"],
        ["", "fr"],
        [undefined, "fr"],
        [null, "fr"],
    ] as const)("maps %s to %s", (lng, expected) => {
        expect(toApiLocale(lng)).toBe(expected);
    });
});
