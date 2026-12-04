import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/core/i18n";
import fr from "@/core/i18n/locales/fr.json";
import en from "@/core/i18n/locales/en.json";
import type { DeparturePlan, DeparturePlanStep } from "@/core/api/mobilities";
import JourJPage from "@/features/jourj/pages/JourJPage";
import { checkedStepsStorageKey, useCheckedSteps } from "@/features/jourj/hooks/useCheckedSteps";
import { departurePlanQueryKey, useDeparturePlan } from "@/features/jourj/hooks/useDeparturePlan";
import { daysUntilDeparture, groupSteps, hasDeparted, isPastStep, stepWindow } from "@/features/jourj/utils/stepWindows";
import { createQueryWrapper } from "../utils/providers";

const active = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/core/hooks/useActiveMobility", () => ({ useActiveMobility: () => active.value }));
vi.mock("@/core/api/mobilities", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/core/api/mobilities")>()),
    getDeparturePlan: vi.fn(),
}));

import { getDeparturePlan } from "@/core/api/mobilities";

const NOW = new Date(2027, 2, 8, 15, 0);
const DEPARTURE_AT = "2027-03-10T12:00:00Z";

const step = (id: string, hours: number, dueAt: string, title = `Step ${id}`): DeparturePlanStep => ({
    id,
    title,
    description: `${title} description`,
    category: "practical",
    hoursBeforeDeparture: hours,
    dueAt,
});

const STEPS = [
    step("0-aa", 48, "2027-03-08T12:00:00Z", "Rassemble tes documents"),
    step("1-bb", 40, "2027-03-08T20:00:00Z", "Vérifie ta carte bancaire"),
    step("2-cc", 24, "2027-03-09T12:00:00Z", "Termine tes bagages"),
    step("3-dd", 0, DEPARTURE_AT, "Rejoins ton logement"),
];

const planWith = (source: DeparturePlan["source"], steps = STEPS) => ({
    data: { data: { locale: "fr", source, departureDate: "2027-03-10", departureAt: DEPARTURE_AT, steps } },
});

const serverError = () =>
    new AxiosError("boom", "ERR_BAD_RESPONSE", undefined, undefined, {
        status: 500,
        statusText: "",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { error: { code: "INTERNAL_ERROR", message: "Erreur serveur" } },
    });

function renderPage() {
    const Wrapper = createQueryWrapper();
    return render(
        <MemoryRouter>
            <Wrapper>
                <JourJPage />
            </Wrapper>
        </MemoryRouter>,
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    active.value = {
        mobility: { id: "m1", destinationId: "d1" },
        destination: { city: "Lisbonne", country: "Portugal" },
        isLoading: false,
        hasNoMobility: false,
    };
});

afterEach(async () => {
    vi.useRealTimers();
    await act(() => i18n.changeLanguage("fr"));
});

describe("jourj translations", () => {
    it("has the same keys in French and English", () => {
        expect(Object.keys(en.jourj).sort()).toEqual(Object.keys(fr.jourj).sort());
        expect(Object.keys(en.jourj.windows).sort()).toEqual(Object.keys(fr.jourj.windows).sort());
        expect(en.navbar.jourj).toBeTruthy();
        expect(fr.navbar.jourj).toBe("Jour J");
    });
});

describe("step windows", () => {
    it("groups the steps by day relative to now", () => {
        expect(STEPS.map((s) => stepWindow(s.dueAt, NOW))).toEqual(["today", "today", "tomorrow", "later"]);
    });

    it("keeps overdue steps in today", () => {
        expect(stepWindow("2027-03-01T10:00:00Z", NOW)).toBe("today");
    });

    it("reads dueAt as the wall-clock time of the plan", () => {
        expect(isPastStep("2027-03-08T14:59:00Z", NOW)).toBe(true);
        expect(isPastStep("2027-03-08T15:01:00Z", NOW)).toBe(false);
        expect(stepWindow("2027-03-09T23:59:00Z", NOW)).toBe("tomorrow");
        expect(stepWindow("2027-03-10T00:00:00Z", NOW)).toBe("later");
    });

    it("counts the days left and detects the departure", () => {
        expect(daysUntilDeparture(DEPARTURE_AT, NOW)).toBe(2);
        expect(daysUntilDeparture(DEPARTURE_AT, new Date(2027, 1, 1, 8, 0))).toBe(37);
        expect(hasDeparted(DEPARTURE_AT, new Date(2027, 2, 10, 11, 59))).toBe(false);
        expect(hasDeparted(DEPARTURE_AT, new Date(2027, 2, 10, 12, 0))).toBe(true);
    });

    it("drops empty windows and keeps the chronological order", () => {
        const groups = groupSteps([STEPS[3], STEPS[0]], NOW);

        expect(groups.map((g) => g.window)).toEqual(["today", "later"]);
        expect(groups[0].steps).toEqual([STEPS[0]]);
    });
});

describe("useDeparturePlan", () => {
    it("loads the plan in the interface language", async () => {
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        const { result } = renderHook(() => useDeparturePlan("m1"), { wrapper: createQueryWrapper() });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(result.current.data?.steps).toHaveLength(4);
        expect(getDeparturePlan).toHaveBeenCalledWith("m1", "fr");
        expect(departurePlanQueryKey("m1", "fr")).toEqual(["departure-plan", "m1", "fr"]);
    });

    it("waits for a mobility", () => {
        const { result } = renderHook(() => useDeparturePlan(undefined), { wrapper: createQueryWrapper() });

        expect(result.current.fetchStatus).toBe("idle");
        expect(getDeparturePlan).not.toHaveBeenCalled();
    });
});

describe("useCheckedSteps", () => {
    it("stores the ticked steps per mobility", () => {
        const { result } = renderHook(() => useCheckedSteps("m1"));

        act(() => result.current.toggle("1-bb"));
        act(() => result.current.toggle("2-cc"));
        act(() => result.current.toggle("1-bb"));

        expect([...result.current.checked]).toEqual(["2-cc"]);
        expect(JSON.parse(localStorage.getItem(checkedStepsStorageKey("m1"))!)).toEqual(["2-cc"]);
        expect(checkedStepsStorageKey("m1")).toBe("studafly.jourj.m1");
    });

    it("ignores unreadable stored data", () => {
        localStorage.setItem(checkedStepsStorageKey("m1"), "{not json");

        const { result } = renderHook(() => useCheckedSteps("m1"));

        expect(result.current.checked.size).toBe(0);
    });

    it("keeps working when the storage is unavailable", () => {
        const setItem = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
            throw new Error("quota");
        });
        const { result } = renderHook(() => useCheckedSteps("m1"));

        act(() => result.current.toggle("0-aa"));

        expect(setItem).toHaveBeenCalled();
        expect(result.current.checked.has("0-aa")).toBe(true);
        setItem.mockRestore();
    });

    it("switches to the ticks of another mobility", () => {
        localStorage.setItem(checkedStepsStorageKey("m2"), JSON.stringify(["3-dd"]));
        const { result, rerender } = renderHook(({ id }: { id: string }) => useCheckedSteps(id), {
            initialProps: { id: "m1" },
        });

        rerender({ id: "m2" });

        expect([...result.current.checked]).toEqual(["3-dd"]);
    });
});

describe("JourJPage", () => {
    it("groups the steps by window with their time", async () => {
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();

        const today = await screen.findByRole("region", { name: "Aujourd'hui" });
        expect(within(today).getAllByRole("checkbox")).toHaveLength(2);
        expect(within(screen.getByRole("region", { name: "Demain" })).getByText("Termine tes bagages")).toBeInTheDocument();
        expect(within(screen.getByRole("region", { name: "Dans 48 h et plus" })).getByText("Rejoins ton logement")).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 1, name: "Lisbonne" })).toBeInTheDocument();
        expect(within(today).getAllByRole("listitem")[0].querySelector("time")?.getAttribute("dateTime")).toBe("2027-03-08T12:00:00Z");
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("marks overdue steps without hiding them", async () => {
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();

        const overdue = (await screen.findByText("Rassemble tes documents")).closest("li")!;
        expect(overdue).toHaveAttribute("data-past", "true");
        expect(within(overdue).getByText("Échéance passée")).toBeInTheDocument();
        expect(screen.getByText("Vérifie ta carte bancaire").closest("li")).not.toHaveAttribute("data-past");
    });

    it("presents the plan as a preview more than 7 days before departure", async () => {
        vi.setSystemTime(new Date(2027, 1, 1, 8, 0));
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();

        const banner = await screen.findByRole("status");
        expect(banner).toHaveTextContent("Ton plan Jour J, à suivre dans les 2 derniers jours");
        expect(banner).toHaveTextContent("Départ dans 37 jours");
        expect(screen.getByRole("region", { name: "Dans 48 h et plus" })).toBeInTheDocument();
        expect(screen.queryByText("Échéance passée")).not.toBeInTheDocument();
    });

    it("shows no banner from 7 days before departure", async () => {
        vi.setSystemTime(new Date(2027, 2, 3, 8, 0));
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();

        await screen.findByText("0 sur 4 étapes faites");
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("no longer flags overdue steps once departed", async () => {
        vi.setSystemTime(new Date(2027, 2, 11, 10, 0));
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();

        await screen.findByText("0 sur 4 étapes faites");
        expect(screen.queryByText("Échéance passée")).not.toBeInTheDocument();
        expect(document.querySelectorAll("[data-past]")).toHaveLength(0);
    });

    it("counts and remembers the ticked steps", async () => {
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        const { unmount } = renderPage();

        fireEvent.click(await screen.findByRole("checkbox", { name: /Termine tes bagages/ }));

        expect(screen.getByText("1 sur 4 étapes faites")).toBeInTheDocument();
        expect(screen.getByRole("progressbar", { name: "Avancement du Jour J" })).toHaveAttribute("aria-valuenow", "25");
        unmount();

        renderPage();
        expect(await screen.findByRole("checkbox", { name: /Termine tes bagages/ })).toBeChecked();
        expect(screen.getByRole("checkbox", { name: /Rejoins ton logement/ })).not.toBeChecked();
        expect(screen.getByText("1 sur 4 étapes faites")).toBeInTheDocument();
    });

    it("ignores stored ids that are not in the plan", async () => {
        localStorage.setItem(checkedStepsStorageKey("m1"), JSON.stringify(["old-step", "3-dd"]));
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();

        expect(await screen.findByText("1 sur 4 étapes faites")).toBeInTheDocument();
    });

    it("shows the AI notice only for an AI plan", async () => {
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("ai") as never);
        const { unmount } = renderPage();

        expect(await screen.findByRole("note")).toHaveTextContent("Contenu rédigé avec l'aide de l'IA");
        unmount();

        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();
        await screen.findByText("0 sur 4 étapes faites");
        expect(screen.queryByRole("note")).not.toBeInTheDocument();
    });

    it("invites to set up a mobility when there is none", () => {
        active.value = { mobility: undefined, destination: undefined, isLoading: false, hasNoMobility: true };
        renderPage();

        expect(screen.getByText("Configure ta mobilité pour préparer ton Jour J.")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Créer ma mobilité" })).toHaveAttribute("href", "/mobility/new");
        expect(getDeparturePlan).not.toHaveBeenCalled();
    });

    it("shows the API error", async () => {
        vi.mocked(getDeparturePlan).mockRejectedValue(serverError());
        renderPage();

        expect(await screen.findByRole("alert")).toHaveTextContent("Erreur serveur");
    });

    it("follows the interface language", async () => {
        await act(() => i18n.changeLanguage("en"));
        vi.mocked(getDeparturePlan).mockResolvedValue(planWith("template") as never);
        renderPage();

        expect(await screen.findByRole("region", { name: "Tomorrow" })).toBeInTheDocument();
        expect(screen.getByText("0 of 4 steps done")).toBeInTheDocument();
        expect(getDeparturePlan).toHaveBeenCalledWith("m1", "en-GB");
    });
});
