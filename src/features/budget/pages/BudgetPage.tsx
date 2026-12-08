import { useState } from "react";
import { Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BudgetLifestyle } from "@/core/api/destinations";
import { getApiErrorMessage } from "@/core/api/errors";
import { useActiveMobility } from "@/core/hooks/useActiveMobility";
import { NoMobilityState } from "@/features/dashboard/components/NoMobilityState";
import { PremiumAiHint } from "@/components/shared/PremiumAiHint";
import { TipsSection } from "@/features/guide/components/TipsSection";
import { useDestinationTips } from "@/features/guide/hooks/useDestinationTips";
import { BudgetBreakdown } from "../components/BudgetBreakdown";
import { LifestyleSelector } from "../components/LifestyleSelector";
import { useDestinationBudget } from "../hooks/useDestinationBudget";

export default function BudgetPage() {
    const { mobility, destination, isLoading, hasNoMobility } = useActiveMobility();
    const [lifestyle, setLifestyle] = useState<BudgetLifestyle>("standard");
    const budget = useDestinationBudget(mobility?.destinationId, lifestyle);
    const { t } = useTranslation();
    const tips = useDestinationTips(mobility?.destinationId);

    if (hasNoMobility) return <NoMobilityState message="Configure ta mobilité pour estimer ton budget sur place." />;

    const savingTips = tips.data?.aiLocked ? (
        <PremiumAiHint kind="budget" />
    ) : (
        <TipsSection
            title={t("ai_content.saving_tips_title")}
            tips={tips.data?.saving}
            isLoading={tips.isLoading}
            error={tips.error}
        />
    );

    return (
        <div className="min-h-[calc(100vh-100px)] bg-gray-50">
            <div className="bg-gradient-to-r from-primary-dark to-primary-light px-6 py-12 text-center text-white">
                <Wallet className="mx-auto mb-4 h-10 w-10 text-secondary" aria-hidden />
                <h1 className="font-heading text-4xl font-bold">Simulateur budget</h1>
                <p className="mt-2 text-white/80">{destination ? `${destination.city} · données de référence` : " "}</p>
            </div>
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
                <LifestyleSelector value={lifestyle} onChange={setLifestyle} />
                {isLoading || budget.isLoading ? (
                    <p className="text-center text-gray-500">Chargement du budget…</p>
                ) : budget.isError || !budget.data ? (
                    <p className="text-center text-red-700" role="alert">
                        {getApiErrorMessage(budget.error, "Pas encore d'estimation pour cette destination.")}
                    </p>
                ) : (
                    <div className="space-y-4" aria-busy={budget.isPlaceholderData}>
                        <div className={budget.isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
                            <BudgetBreakdown budget={budget.data} months={mobility?.stayMonths} />
                        </div>
                        {budget.isPlaceholderData && (
                            <p className="sr-only" role="status">
                                {t("budget_lifestyle.updating")}
                            </p>
                        )}
                        {savingTips}
                    </div>
                )}
            </div>
        </div>
    );
}
