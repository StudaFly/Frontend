import { act, screen } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/core/i18n";
import fr from "@/core/i18n/locales/fr.json";
import en from "@/core/i18n/locales/en.json";
import { DailyTipCard } from "@/features/dashboard/components/DailyTipCard";
import { AiContentNotice } from "@/features/guide/components/AiContentNotice";
import { TipsSection } from "@/features/guide/components/TipsSection";
import { renderWithProviders } from "../utils/providers";

vi.mock("@/core/api/mobilities", () => ({ getDailyTip: vi.fn() }));

import { getDailyTip } from "@/core/api/mobilities";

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
});

afterEach(async () => {
    await act(() => i18n.changeLanguage("fr"));
});

describe("ai_content translations", () => {
    it("has the same keys in French and English", () => {
        expect(Object.keys(en.ai_content).sort()).toEqual(Object.keys(fr.ai_content).sort());
    });
});

describe("DailyTipCard", () => {
    it("shows the tip of the day", async () => {
        vi.mocked(getDailyTip).mockResolvedValue({ data: { data: { locale: "fr", tip: "Garde une copie de ton passeport." } } } as never);
        renderWithProviders(<DailyTipCard mobilityId="m1" />);

        expect(await screen.findByText("Garde une copie de ton passeport.")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Conseil du jour" })).toBeInTheDocument();
        expect(getDailyTip).toHaveBeenCalledWith("m1", "fr");
    });

    it("renders nothing without a tip", async () => {
        vi.mocked(getDailyTip).mockResolvedValue({ data: { data: { locale: "fr", tip: null } } } as never);
        const { container } = renderWithProviders(<DailyTipCard mobilityId="m1" />);

        await vi.waitFor(() => expect(getDailyTip).toHaveBeenCalled());
        expect(container).toBeEmptyDOMElement();
    });

    it("shows the API error", async () => {
        vi.mocked(getDailyTip).mockRejectedValue(serverError());
        renderWithProviders(<DailyTipCard mobilityId="m1" />);

        expect(await screen.findByRole("alert")).toHaveTextContent("Erreur serveur");
    });
});

describe("TipsSection", () => {
    it("lists the tips under its title", () => {
        renderWithProviders(<TipsSection title="Conseils culturels" tips={["Dis bonjour", "Sois ponctuel"]} isLoading={false} error={null} />);

        expect(screen.getByRole("region", { name: "Conseils culturels" })).toBeInTheDocument();
        expect(screen.getAllByRole("listitem")).toHaveLength(2);
    });

    it("renders nothing without tips", () => {
        const { container } = renderWithProviders(<TipsSection title="Conseils" tips={[]} isLoading={false} error={null} />);

        expect(container).toBeEmptyDOMElement();
    });

    it("shows loading and error states", () => {
        const { rerender } = renderWithProviders(<TipsSection title="Conseils" tips={undefined} isLoading error={null} />);
        expect(screen.getByText("Chargement des conseils…")).toBeInTheDocument();

        rerender(<TipsSection title="Conseils" tips={undefined} isLoading={false} error={new Error("x")} />);
        expect(screen.getByRole("alert")).toHaveTextContent("Impossible de charger les conseils.");
    });
});

describe("AiContentNotice", () => {
    it("is hidden for curated content", () => {
        const { container } = renderWithProviders(<AiContentNotice source="curated" />);

        expect(container).toBeEmptyDOMElement();
    });

    it.each(["mixed", "ai"] as const)("is shown for %s content", (source) => {
        renderWithProviders(<AiContentNotice source={source} />);

        expect(screen.getByRole("note")).toHaveTextContent("Contenu rédigé avec l'aide de l'IA");
    });

    it("follows the UI language", async () => {
        await act(() => i18n.changeLanguage("en"));
        renderWithProviders(<AiContentNotice source="ai" />);

        expect(screen.getByRole("note")).toHaveTextContent("Written with the help of AI");
    });
});
