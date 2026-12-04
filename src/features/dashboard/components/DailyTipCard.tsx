import { Lightbulb } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getApiErrorMessage } from "@/core/api/errors";
import { useDailyTip } from "../hooks/useDailyTip";

/** "Tip of the day" card; nothing while loading or when the destination has no tips yet. */
export function DailyTipCard({ mobilityId }: { mobilityId: string }) {
    const { t } = useTranslation();
    const dailyTip = useDailyTip(mobilityId);

    if (dailyTip.isError) {
        return (
            <p className="text-sm text-red-500 lg:col-span-2" role="alert">
                {getApiErrorMessage(dailyTip.error, t("ai_content.error"))}
            </p>
        );
    }
    const tip = dailyTip.data?.tip;
    if (!tip) return null;

    return (
        <section
            className="flex gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 lg:col-span-2"
            aria-labelledby="daily-tip-title"
        >
            <Lightbulb className="h-6 w-6 shrink-0 text-secondary" aria-hidden />
            <div>
                <h2 id="daily-tip-title" className="font-heading text-lg font-bold text-primary-dark">
                    {t("ai_content.daily_tip_title")}
                </h2>
                <p className="mt-1 text-gray-700">{tip}</p>
            </div>
        </section>
    );
}
