import { render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import BudgetPage from "@/features/budget/pages/BudgetPage";
import { useSessionStore } from "@/core/auth/sessionStore";
import GuidePage from "@/features/guide/pages/GuidePage";

const active = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/core/hooks/useActiveMobility", () => ({ useActiveMobility: () => active.value }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { firstName: "Lucas" } }) }));
vi.mock("@/core/api/mobilities", () => ({ getProgress: vi.fn(), getDailyTip: vi.fn() }));
vi.mock("@/core/api/destinations", () => ({
    getDestinationBudget: vi.fn(),
    getDestinationGuide: vi.fn(),
    getDestinationTips: vi.fn(),
}));

import { getDailyTip, getProgress } from "@/core/api/mobilities";
import { getDestinationBudget, getDestinationGuide, getDestinationTips } from "@/core/api/destinations";

const TIPS = { locale: "fr", saving: ["Achète une carte jeune"], cultural: ["On dîne tard en Espagne"] };

const inDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const mobility = { id: "m1", type: "erasmus", destinationId: "d1", departureDate: inDays(47), returnDate: inDays(47 + 183), school: null, daysUntilDeparture: 47, stayMonths: 6 };

function renderPage(ui: ReactElement) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>{ui}</MemoryRouter>
        </QueryClientProvider>,
    );
}

const AI_BADGE = "Contenu généré par IA, vérifie les informations officielles";

describe("student pages", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        active.value = {
            mobility,
            destination: { id: "d1", city: "Barcelone", country: "Espagne" },
            isLoading: false,
            hasNoMobility: false,
        };
        vi.mocked(getDestinationTips).mockResolvedValue({ data: { data: TIPS } } as never);
        vi.mocked(getDailyTip).mockResolvedValue({ data: { data: { locale: "fr", tip: "Scanne ton passeport." } } } as never);
    });

    it("dashboard shows countdown, progress and next deadlines", async () => {
        vi.mocked(getProgress).mockResolvedValue({
            data: {
                data: {
                    mobilityId: "m1",
                    totalTasks: 3,
                    completedTasks: 1,
                    percent: 33,
                    daysUntilDeparture: 47,
                    overdueTasks: 0,
                    byCategory: [
                        { category: "admin", label: "Admin", done: 1, total: 2 },
                        { category: "housing", label: "Logement", done: 0, total: 1 },
                    ],
                    nextTasks: [
                        { id: "t2", title: "Dossier visa", category: "admin", deadline: inDays(5), daysUntilDeadline: 5, isCompleted: false, priority: 1 },
                        { id: "t3", title: "Logement", category: "housing", deadline: inDays(30), daysUntilDeadline: 30, isCompleted: false, priority: 1 },
                    ],
                },
            },
        } as never);
        renderPage(<DashboardPage />);

        expect(await screen.findByText("Dossier visa")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Lucas !" })).toBeInTheDocument();
        expect(screen.getByText("Barcelone · Erasmus")).toBeInTheDocument();
        expect(screen.getByText("47 j")).toBeInTheDocument();
        expect(screen.getByText("33%")).toBeInTheDocument();
        expect(screen.getByText("Dans 5 jours")).toBeInTheDocument();
        expect(screen.queryByText("Passeport")).not.toBeInTheDocument();
        expect(await screen.findByText("Scanne ton passeport.")).toBeInTheDocument();
        expect(getDailyTip).toHaveBeenCalledWith("m1", "fr");
        expect(getProgress).toHaveBeenCalledWith("m1", "fr");
        const shortcuts = screen.getByRole("navigation", { name: "Accès rapides" });
        expect(within(shortcuts).getByRole("link", { name: /^Jour J ?\(Premium\)$/ })).toHaveAttribute("href", "/jourj");
        expect(within(shortcuts).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual([
            "Timeline",
            "Checklist",
            "Documents",
            "Budget",
            "Guide",
            "Jour J(Premium)",
        ]);
    });

    it("dashboard drops the Premium star of the Jour J shortcut for a Premium account", async () => {
        useSessionStore.setState({ user: { premium: { active: true, source: "organization", until: null } } as never });
        vi.mocked(getProgress).mockResolvedValue({
            data: {
                data: {
                    mobilityId: "m1",
                    totalTasks: 0,
                    completedTasks: 0,
                    percent: 0,
                    daysUntilDeparture: 47,
                    overdueTasks: 0,
                    byCategory: [],
                    nextTasks: [],
                },
            },
        } as never);
        renderPage(<DashboardPage />);

        const shortcuts = await screen.findByRole("navigation", { name: "Accès rapides" });
        expect(within(shortcuts).getByRole("link", { name: "Jour J" })).toHaveAttribute("href", "/jourj");
        useSessionStore.setState({ user: null });
    });

    it("dashboard hides the daily tip when there is none", async () => {
        vi.mocked(getDailyTip).mockResolvedValue({ data: { data: { locale: "fr", tip: null } } } as never);
        vi.mocked(getProgress).mockResolvedValue({
            data: {
                data: { mobilityId: "m1", totalTasks: 0, completedTasks: 0, percent: 0, daysUntilDeparture: 47, overdueTasks: 0, byCategory: [], nextTasks: [] },
            },
        } as never);
        renderPage(<DashboardPage />);

        expect(await screen.findByText("Aucune échéance à venir. Bravo ! 🎉")).toBeInTheDocument();
        await vi.waitFor(() => expect(getDailyTip).toHaveBeenCalled());
        expect(screen.queryByText("Conseil du jour")).not.toBeInTheDocument();
    });

    it("invites to create a mobility when there is none", () => {
        active.value = { hasNoMobility: true };
        renderPage(<DashboardPage />);
        expect(screen.getByRole("link", { name: "Créer ma mobilité" })).toHaveAttribute("href", "/mobility/new");
    });

    it("budget page shows the reference budget of the destination", async () => {
        vi.mocked(getDestinationBudget).mockResolvedValue({
            data: {
                data: {
                    destinationId: "d1",
                    city: "Barcelone",
                    country: "Espagne",
                    monthlyTotalMin: 900,
                    monthlyTotalMax: 1300,
                    currency: "EUR",
                    breakdown: [{ key: "housing", label: "Logement", amountMin: 500, amountMax: 850, currency: "EUR" }],
                    tips: [],
                },
            },
        } as never);
        renderPage(<BudgetPage />);

        expect(await screen.findByText("Logement")).toBeInTheDocument();
        expect(getDestinationBudget).toHaveBeenCalledWith("d1", "standard");
        expect(screen.getByText("Estimation")).toBeInTheDocument();
        expect(screen.getByText(/sur 6 mois/)).toBeInTheDocument();
        expect(await screen.findByRole("region", { name: "Conseils pour économiser" })).toHaveTextContent("Achète une carte jeune");
        expect(getDestinationTips).toHaveBeenCalledWith("d1", "fr");
        expect(screen.queryByText("On dîne tard en Espagne")).not.toBeInTheDocument();
    });

    it("guide page shows sections and callable contacts", async () => {
        vi.mocked(getDestinationGuide).mockResolvedValue({
            data: {
                data: {
                    destinationId: "d1",
                    city: "Barcelone",
                    country: "Espagne",
                    locale: "fr",
                    source: "curated",
                    sections: [{ key: "transport", title: "Transports", content: "T-Casual", source: "curated" }],
                    tips: ["Menu del día"],
                    keySteps: [{ title: "Visa", description: "Préparer le dossier", timing: "-4 mois" }],
                    keyStepsSource: "curated",
                    emergencyContacts: { urgences: "112" },
                    usefulApps: [],
                },
            },
        } as never);
        renderPage(<GuidePage />);

        expect(await screen.findByText("Transports")).toBeInTheDocument();
        expect(screen.getByText("Menu del día")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /112/ })).toHaveAttribute("href", "tel:112");
        expect(screen.getByText("Préparer le dossier")).toBeInTheDocument();
        expect(getDestinationGuide).toHaveBeenCalledWith("d1", "fr");
        expect(await screen.findByRole("region", { name: "Conseils culturels" })).toHaveTextContent("On dîne tard en Espagne");
        expect(screen.queryByRole("note")).not.toBeInTheDocument();
        expect(screen.getAllByTitle(AI_BADGE)).toHaveLength(1);
        expect(within(screen.getByRole("region", { name: "Conseils culturels" })).getByTitle(AI_BADGE)).toBeInTheDocument();
    });

    it("guide page hints at Premium once when AI parts are locked", async () => {
        vi.mocked(getDestinationGuide).mockResolvedValue({
            data: {
                data: {
                    destinationId: "d1",
                    city: "Barcelone",
                    country: "Espagne",
                    locale: "fr",
                    source: "curated",
                    sections: [{ key: "transport", title: "Transports", content: "T-Casual", source: "curated" }],
                    tips: [],
                    keySteps: [],
                    keyStepsSource: null,
                    emergencyContacts: {},
                    usefulApps: [],
                    aiLocked: true,
                },
            },
        } as never);
        vi.mocked(getDestinationTips).mockResolvedValue({
            data: { data: { locale: "fr", saving: [], cultural: [], aiLocked: true } },
        } as never);
        renderPage(<GuidePage />);

        expect(await screen.findAllByText("Plus de contenu IA sur cette destination avec Premium.")).toHaveLength(1);
        expect(screen.queryByTitle(AI_BADGE)).not.toBeInTheDocument();
    });

    it("budget page replaces the saving tips by a Premium hint when they are locked", async () => {
        vi.mocked(getDestinationBudget).mockResolvedValue({
            data: {
                data: {
                    destinationId: "d1",
                    city: "Barcelone",
                    country: "Espagne",
                    monthlyTotalMin: 900,
                    monthlyTotalMax: 1300,
                    currency: "EUR",
                    breakdown: [{ key: "housing", label: "Logement", amountMin: 500, amountMax: 850, currency: "EUR" }],
                    tips: [],
                },
            },
        } as never);
        vi.mocked(getDestinationTips).mockResolvedValue({
            data: { data: { locale: "fr", saving: [], cultural: [], aiLocked: true } },
        } as never);
        renderPage(<BudgetPage />);

        expect(await screen.findByText("Conseils IA pour économiser disponibles avec Premium.")).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Conseils pour économiser" })).not.toBeInTheDocument();
    });

    it("guide page flags AI content", async () => {
        vi.mocked(getDestinationGuide).mockResolvedValue({
            data: {
                data: {
                    destinationId: "d1",
                    city: "Barcelone",
                    country: "Espagne",
                    locale: "fr",
                    source: "mixed",
                    sections: [
                        { key: "transport", title: "Transports", content: "T-Casual", source: "curated" },
                        { key: "health", title: "Santé", content: "Demande ta carte européenne.", source: "ai" },
                    ],
                    tips: [],
                    keySteps: [{ title: "Logement", description: "Réserver une chambre", timing: "-2 mois" }],
                    keyStepsSource: "ai",
                    emergencyContacts: {},
                    usefulApps: [],
                },
            },
        } as never);
        vi.mocked(getDestinationTips).mockResolvedValue({ data: { data: { locale: "fr", saving: [], cultural: [] } } } as never);
        renderPage(<GuidePage />);

        expect(await screen.findByRole("note")).toHaveTextContent("vérifie les informations officielles");
        expect(screen.getAllByTitle(AI_BADGE)).toHaveLength(2);
        expect(screen.getByRole("heading", { name: "Santé" }).parentElement).toContainElement(screen.getAllByTitle(AI_BADGE)[0]);
        expect(screen.getByRole("heading", { name: "Transports" }).parentElement?.querySelector("[title]")).toBeNull();
        await vi.waitFor(() => expect(getDestinationTips).toHaveBeenCalled());
        expect(screen.queryByRole("region", { name: "Conseils culturels" })).not.toBeInTheDocument();
    });
});
