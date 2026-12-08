import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import fr from "@/core/i18n/locales/fr.json";
import en from "@/core/i18n/locales/en.json";
import BudgetPage from "@/features/budget/pages/BudgetPage";
import { LifestyleSelector } from "@/features/budget/components/LifestyleSelector";
import { budgetQueryKey, useDestinationBudget } from "@/features/budget/hooks/useDestinationBudget";
import { createQueryWrapper } from "../utils/providers";

const active = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/core/hooks/useActiveMobility", () => ({ useActiveMobility: () => active.value }));
vi.mock("@/core/api/destinations", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/core/api/destinations")>()),
    getDestinationBudget: vi.fn(),
    getDestinationTips: vi.fn(),
}));

import { getDestinationBudget, getDestinationTips, type BudgetLifestyle } from "@/core/api/destinations";

const TOTALS: Record<BudgetLifestyle, [number, number]> = {
    economy: [795, 1093],
    standard: [900, 1300],
    comfort: [1308, 1746],
};

const budgetFor = (lifestyle: BudgetLifestyle) => ({
    data: {
        data: {
            destinationId: "d1",
            city: "Barcelone",
            country: "Espagne",
            lifestyle,
            monthlyTotalMin: TOTALS[lifestyle][0],
            monthlyTotalMax: TOTALS[lifestyle][1],
            currency: "EUR",
            breakdown: [{ key: "housing", label: "Logement", amountMin: TOTALS[lifestyle][0] / 2, amountMax: 600, currency: "EUR" }],
            tips: [],
        },
    },
});

function renderPage() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <BudgetPage />
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

const serverError = () =>
    new AxiosError("boom", "ERR_BAD_RESPONSE", undefined, undefined, {
        status: 500,
        statusText: "",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { error: { code: "INTERNAL_ERROR", message: "Erreur serveur" } },
    });

beforeEach(() => {
    vi.clearAllMocks();
    active.value = {
        mobility: { id: "m1", destinationId: "d1", stayMonths: null },
        destination: { id: "d1", city: "Barcelone", country: "Espagne" },
        isLoading: false,
        hasNoMobility: false,
    };
    vi.mocked(getDestinationBudget).mockImplementation((_id, lifestyle) => Promise.resolve(budgetFor(lifestyle) as never));
    vi.mocked(getDestinationTips).mockResolvedValue({
        data: { data: { locale: "fr", saving: ["Achète une carte jeune"], cultural: [] } },
    } as never);
});

describe("budget_lifestyle translations", () => {
    it("has the same keys in French and English", () => {
        expect(Object.keys(en.budget_lifestyle).sort()).toEqual(Object.keys(fr.budget_lifestyle).sort());
    });
});

describe("LifestyleSelector", () => {
    it("is an accessible radio group", () => {
        const onChange = vi.fn();
        render(<LifestyleSelector value="standard" onChange={onChange} />);

        expect(screen.getByRole("radiogroup", { name: "Style de vie" })).toBeInTheDocument();
        expect(screen.getByRole("radio", { name: "Standard" })).toHaveAttribute("aria-checked", "true");
        expect(screen.getByRole("radio", { name: "Économique" })).toHaveAttribute("aria-checked", "false");

        fireEvent.click(screen.getByRole("radio", { name: "Confort" }));
        expect(onChange).toHaveBeenCalledWith("comfort");
    });
});

describe("useDestinationBudget", () => {
    it("puts the lifestyle in the query key and the request", async () => {
        expect(budgetQueryKey("d1", "comfort")).toEqual(["budget", "d1", "comfort"]);
        const { result } = renderHook(() => useDestinationBudget("d1", "economy"), { wrapper: createQueryWrapper() });

        await waitFor(() => expect(result.current.data?.lifestyle).toBe("economy"));
        expect(getDestinationBudget).toHaveBeenCalledWith("d1", "economy");
    });

    it("keeps the previous budget while the next one loads", async () => {
        const { result, rerender } = renderHook(({ lifestyle }) => useDestinationBudget("d1", lifestyle), {
            wrapper: createQueryWrapper(),
            initialProps: { lifestyle: "standard" as BudgetLifestyle },
        });
        await waitFor(() => expect(result.current.data?.lifestyle).toBe("standard"));
        vi.mocked(getDestinationBudget).mockReturnValue(new Promise(() => {}));

        rerender({ lifestyle: "comfort" });

        expect(result.current.isPlaceholderData).toBe(true);
        expect(result.current.data?.lifestyle).toBe("standard");
    });

    it("waits for an id and respects the enabled option", () => {
        renderHook(() => useDestinationBudget(undefined), { wrapper: createQueryWrapper() });
        renderHook(() => useDestinationBudget("d1", "standard", { enabled: false }), { wrapper: createQueryWrapper() });

        expect(getDestinationBudget).not.toHaveBeenCalled();
    });
});

describe("BudgetPage lifestyles", () => {
    it("loads the standard budget, then the chosen lifestyle", async () => {
        renderPage();

        expect(await screen.findByText("900 € – 1 300 €")).toBeInTheDocument();
        expect(getDestinationBudget).toHaveBeenCalledWith("d1", "standard");

        fireEvent.click(screen.getByRole("radio", { name: "Confort" }));

        expect(await screen.findByText("1 308 € – 1 746 €")).toBeInTheDocument();
        expect(getDestinationBudget).toHaveBeenLastCalledWith("d1", "comfort");
        expect(screen.getByRole("radio", { name: "Confort" })).toHaveAttribute("aria-checked", "true");
        expect(screen.getByText("Estimation")).toBeInTheDocument();
    });

    it("keeps the saving tips below the breakdown for every lifestyle", async () => {
        renderPage();
        const tips = await screen.findByRole("region", { name: "Conseils pour économiser" });
        const total = screen.getByText("900 € – 1 300 €");
        expect(total.compareDocumentPosition(tips) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        fireEvent.click(screen.getByRole("radio", { name: "Économique" }));

        const economyTotal = await screen.findByText("795 € – 1 093 €");
        const economyTips = screen.getByRole("region", { name: "Conseils pour économiser" });
        expect(economyTotal.compareDocumentPosition(economyTips) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("keeps the figures on screen while switching", async () => {
        renderPage();
        await screen.findByText("900 € – 1 300 €");
        vi.mocked(getDestinationBudget).mockReturnValue(new Promise(() => {}));

        await act(async () => {
            fireEvent.click(screen.getByRole("radio", { name: "Confort" }));
        });

        expect(screen.getByText("900 € – 1 300 €")).toBeInTheDocument();
        expect(screen.getByRole("status")).toHaveTextContent("Mise à jour du budget…");
        expect(screen.queryByText("Chargement du budget…")).not.toBeInTheDocument();
    });

    it("shows the loading then the error state", async () => {
        vi.mocked(getDestinationBudget).mockRejectedValue(serverError());
        renderPage();

        expect(screen.getByText("Chargement du budget…")).toBeInTheDocument();
        expect(await screen.findByRole("alert")).toHaveTextContent("Erreur serveur");
    });
});
