import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useSessionStore } from "@/core/auth/sessionStore";
import { useApiLocale } from "@/core/hooks/useApiLocale";
import { API_LOCALES, DEFAULT_API_LOCALE } from "@/core/i18n/apiLocale";

const student = { id: "u1", firstName: "Lucas", lastName: "Martin", email: "l@example.com", avatar: null, avatarType: "emoji" as const };

afterEach(() => {
    act(() => useSessionStore.setState({ user: null }));
});

describe("content language", () => {
    it("offers the three backend languages, French first", () => {
        expect(API_LOCALES).toEqual(["fr", "en-GB", "es"]);
        expect(DEFAULT_API_LOCALE).toBe("fr");
    });

    it("is French without a session or a profile language", () => {
        const { result, rerender } = renderHook(() => useApiLocale());
        expect(result.current).toBe("fr");

        act(() => useSessionStore.setState({ user: { ...student, locale: null } }));
        rerender();
        expect(result.current).toBe("fr");
    });

    it("follows the profile language", () => {
        act(() => useSessionStore.setState({ user: { ...student, locale: "es" } }));
        const { result } = renderHook(() => useApiLocale());

        expect(result.current).toBe("es");

        act(() => useSessionStore.setState({ user: { ...student, locale: "en-GB" } }));
        expect(result.current).toBe("en-GB");
    });
});
