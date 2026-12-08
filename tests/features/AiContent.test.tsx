import { act, fireEvent, screen } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/core/i18n";
import fr from "@/core/i18n/locales/fr.json";
import en from "@/core/i18n/locales/en.json";
import { AiBadge } from "@/components/shared/AiBadge";
import { PremiumAiHint } from "@/components/shared/PremiumAiHint";
import { TaskItem } from "@/features/checklist/components/TaskItem";
import type { Task, TaskSource } from "@/features/checklist/types/task";
import { DailyTipCard } from "@/features/dashboard/components/DailyTipCard";
import { AiContentNotice } from "@/features/guide/components/AiContentNotice";
import { TipsSection } from "@/features/guide/components/TipsSection";
import { TimelineEventCard } from "@/features/timeline/components/TimelineEventCard";
import type { TimelineEvent } from "@/features/timeline/types/event";
import { renderWithProviders } from "../utils/providers";

vi.mock("@/core/api/mobilities", () => ({ getDailyTip: vi.fn() }));

import { getDailyTip } from "@/core/api/mobilities";

const BADGE_LABEL = "Contenu généré par IA, vérifie les informations officielles";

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
        expect(screen.getByTitle(BADGE_LABEL)).toBeInTheDocument();
        expect(getDailyTip).toHaveBeenCalledWith("m1", "fr");
    });

    it("hints at Premium when the tip is locked", async () => {
        vi.mocked(getDailyTip).mockResolvedValue({ data: { data: { locale: "fr", tip: null, aiLocked: true } } } as never);
        renderWithProviders(<DailyTipCard mobilityId="m1" />);

        expect(await screen.findByText("Un conseil du jour généré par IA t'attend avec Premium.")).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Conseil du jour" })).not.toBeInTheDocument();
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
        expect(screen.getByTitle(BADGE_LABEL)).toBeInTheDocument();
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

describe("PremiumAiHint", () => {
    it("has a text for every screen in both languages", () => {
        expect(Object.keys(fr.ai_content.premium_hint).sort()).toEqual(["budget", "daily_tip", "guide"]);
        expect(Object.keys(en.ai_content.premium_hint).sort()).toEqual(Object.keys(fr.ai_content.premium_hint).sort());
    });

    it("is a single line of text", () => {
        renderWithProviders(<PremiumAiHint kind="guide" />);

        expect(screen.getByText("Plus de contenu IA sur cette destination avec Premium.").tagName).toBe("P");
    });
});

describe("AiBadge", () => {
    it("shows a short tag and a full label for screen readers", () => {
        renderWithProviders(<AiBadge />);

        expect(screen.getByText("IA")).toHaveAttribute("aria-hidden");
        expect(screen.getByText(BADGE_LABEL)).toHaveClass("sr-only");
    });

    it("follows the UI language", async () => {
        await act(() => i18n.changeLanguage("en"));
        renderWithProviders(<AiBadge />);

        expect(screen.getByText("AI")).toBeInTheDocument();
        expect(screen.getByTitle("AI-generated content, check the official information")).toBeInTheDocument();
    });
});

const task = (source: TaskSource | null, links: Task["links"] = [], description = ""): Task => ({
    id: "t1",
    mobilityId: "m1",
    title: "Demander la carte européenne",
    description,
    category: "health",
    deadline: null,
    daysUntilDeadline: null,
    isCompleted: false,
    priority: 2,
    source,
    links,
});

const LINKS = [
    { label: "Études à l'étranger : ta prise en charge santé (ameli)", url: "https://www.ameli.fr/etudes" },
    { label: "CLEISS : sécurité sociale et séjours à l'étranger", url: "https://www.cleiss.fr/" },
];

describe("TaskItem official sources", () => {
    it("lists the sources as safe external links once the task is opened", () => {
        const onToggle = vi.fn();
        renderWithProviders(<TaskItem task={task("ai", LINKS, "Commande-la sur ton compte.")} onToggle={onToggle} />);

        expect(screen.queryByText("Sources officielles")).not.toBeInTheDocument();
        fireEvent.click(screen.getByText("Demander la carte européenne"));

        expect(screen.getByText("Commande-la sur ton compte.")).toBeInTheDocument();
        expect(screen.getByText("Sources officielles")).toBeInTheDocument();
        const link = screen.getByRole("link", { name: /ameli.*s'ouvre dans un nouvel onglet/ });
        expect(link).toHaveAttribute("href", "https://www.ameli.fr/etudes");
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
        expect(screen.getAllByRole("link")).toHaveLength(2);

        fireEvent.click(link);
        expect(screen.getByText("Sources officielles")).toBeInTheDocument();
        expect(onToggle).not.toHaveBeenCalled();
    });

    it("opens a task that only has sources", () => {
        renderWithProviders(<TaskItem task={task("ai", LINKS)} onToggle={vi.fn()} />);

        fireEvent.click(screen.getByRole("button", { name: /Demander la carte européenne/ }));

        expect(screen.getAllByRole("link")).toHaveLength(2);
    });

    it("shows no source block without links", () => {
        renderWithProviders(<TaskItem task={task("template", [], "Une description.")} onToggle={vi.fn()} />);

        fireEvent.click(screen.getByText("Demander la carte européenne"));

        expect(screen.getByText("Une description.")).toBeInTheDocument();
        expect(screen.queryByText("Sources officielles")).not.toBeInTheDocument();
    });
});

describe("TaskItem AI badge", () => {
    it("tags an AI task", () => {
        renderWithProviders(<TaskItem task={task("ai")} onToggle={vi.fn()} />);

        expect(screen.getByTitle(BADGE_LABEL)).toBeInTheDocument();
    });

    it.each(["template", "custom", null] as const)("leaves a %s task untagged", (source) => {
        renderWithProviders(<TaskItem task={task(source)} onToggle={vi.fn()} />);

        expect(screen.queryByTitle(BADGE_LABEL)).not.toBeInTheDocument();
    });
});

describe("TimelineEventCard AI badge", () => {
    const event = (isAi: boolean): TimelineEvent => ({
        id: "e1",
        periodId: "one-month-before",
        title: "Réserver le vol",
        description: "",
        category: "practical",
        icon: "plane",
        isAi,
    });

    it.each([
        [true, 1],
        [false, 0],
    ])("isAi=%s shows %i badge", (isAi, count) => {
        renderWithProviders(<TimelineEventCard event={event(isAi)} isLast dotColor="bg-primary" />);

        expect(screen.queryAllByTitle(BADGE_LABEL)).toHaveLength(count);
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
