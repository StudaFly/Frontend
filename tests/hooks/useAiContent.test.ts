import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/core/i18n";
import { useDestinationGuide, guideQueryKey } from "@/features/guide/hooks/useDestinationGuide";
import { useDestinationTips, tipsQueryKey } from "@/features/guide/hooks/useDestinationTips";
import { useDailyTip, dailyTipQueryKey } from "@/features/dashboard/hooks/useDailyTip";
import { createQueryWrapper } from "../utils/providers";

vi.mock("@/core/api/destinations", () => ({ getDestinationGuide: vi.fn(), getDestinationTips: vi.fn() }));
vi.mock("@/core/api/mobilities", () => ({ getDailyTip: vi.fn() }));

import { getDestinationGuide, getDestinationTips } from "@/core/api/destinations";
import { getDailyTip } from "@/core/api/mobilities";

const reply = (data: unknown) => ({ data: { data, message: "OK" } }) as never;

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDestinationGuide).mockResolvedValue(reply({ sections: [], source: "curated", locale: "fr" }));
    vi.mocked(getDestinationTips).mockResolvedValue(reply({ locale: "fr", saving: ["Cuisine"], cultural: [] }));
    vi.mocked(getDailyTip).mockResolvedValue(reply({ locale: "fr", tip: "Bois de l'eau" }));
});

afterEach(async () => {
    await act(() => i18n.changeLanguage("fr"));
});

describe("AI content hooks", () => {
    it("use the language in their query keys", () => {
        expect(guideQueryKey("d1", "es")).toEqual(["guide", "d1", "es"]);
        expect(tipsQueryKey("d1", "fr")).toEqual(["tips", "d1", "fr"]);
        expect(dailyTipQueryKey("m1", "en-GB")).toEqual(["daily-tip", "m1", "en-GB"]);
    });

    it("load the guide in French by default", async () => {
        const { result } = renderHook(() => useDestinationGuide("d1"), { wrapper: createQueryWrapper() });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(getDestinationGuide).toHaveBeenCalledWith("d1", "fr");
    });

    it("follow the UI language", async () => {
        await act(() => i18n.changeLanguage("en"));
        const { result } = renderHook(() => useDestinationTips("d1"), { wrapper: createQueryWrapper() });

        await waitFor(() => expect(result.current.data?.saving).toEqual(["Cuisine"]));
        expect(getDestinationTips).toHaveBeenCalledWith("d1", "en-GB");
    });

    it("load the daily tip of the mobility", async () => {
        const { result } = renderHook(() => useDailyTip("m1"), { wrapper: createQueryWrapper() });

        await waitFor(() => expect(result.current.data?.tip).toBe("Bois de l'eau"));
        expect(getDailyTip).toHaveBeenCalledWith("m1", "fr");
    });

    it("wait for an id and respect the enabled option", () => {
        renderHook(() => useDestinationGuide(undefined), { wrapper: createQueryWrapper() });
        renderHook(() => useDestinationGuide("d1", { enabled: false }), { wrapper: createQueryWrapper() });
        renderHook(() => useDestinationTips(undefined), { wrapper: createQueryWrapper() });
        renderHook(() => useDailyTip(undefined), { wrapper: createQueryWrapper() });

        expect(getDestinationGuide).not.toHaveBeenCalled();
        expect(getDestinationTips).not.toHaveBeenCalled();
        expect(getDailyTip).not.toHaveBeenCalled();
    });
});
