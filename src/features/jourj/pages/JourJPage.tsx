import { CalendarClock, Lock, PlaneTakeoff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getApiErrorMessage } from "@/core/api/errors";
import { useActiveMobility } from "@/core/hooks/useActiveMobility";
import { useAiAccess } from "@/core/hooks/useAiAccess";
import { NoMobilityState } from "@/features/dashboard/components/NoMobilityState";
import { AiContentNotice } from "@/features/guide/components/AiContentNotice";
import { DepartureStepItem } from "../components/DepartureStepItem";
import { useDeparturePlan } from "../hooks/useDeparturePlan";
import { useToggleDepartureStep } from "../hooks/useToggleDepartureStep";
import { useNow } from "../hooks/useNow";
import { PREVIEW_UNTIL_DAYS, daysUntilDeparture, groupSteps, hasDeparted, isPastStep } from "../utils/stepWindows";

export default function JourJPage() {
    const { t } = useTranslation();
    const { mobility, destination, isLoading, hasNoMobility } = useActiveMobility();
    const plan = useDeparturePlan(mobility?.id);
    const toggle = useToggleDepartureStep(mobility?.id);
    const now = useNow();
    const premium = useAiAccess();

    if (hasNoMobility) return <NoMobilityState message={t("jourj.no_mobility")} />;

    const steps = plan.data?.steps ?? [];
    const done = steps.filter((step) => step.checked).length;
    const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
    const departureAt = plan.data?.departureAt;
    const daysLeft = departureAt ? daysUntilDeparture(departureAt, now) : 0;
    const departed = departureAt ? hasDeparted(departureAt, now) : false;

    return (
        <div className="min-h-[calc(100vh-100px)] bg-gray-50">
            <div className="bg-gradient-to-r from-primary-dark to-primary-light px-6 py-12 text-center text-white">
                <PlaneTakeoff className="mx-auto mb-4 h-10 w-10 text-secondary" aria-hidden />
                <p className="text-sm text-white/70">{t("jourj.kicker")}</p>
                <h1 className="font-heading text-4xl font-bold">{destination?.city ?? t("jourj.title")}</h1>
                <p className="mx-auto mt-2 max-w-xl text-white/80">{t("jourj.subtitle")}</p>
            </div>

            <div className="mx-auto max-w-3xl px-4 py-8">
                {!premium ? (
                    <section aria-labelledby="jourj-locked" className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
                        <Lock className="mx-auto mb-3 h-6 w-6 text-secondary" aria-hidden />
                        <h2 id="jourj-locked" className="font-heading text-xl font-bold text-primary-dark">
                            {t("jourj.locked.title")}
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-gray-600">{t("jourj.locked.text")}</p>
                        <p className="mt-4 inline-block rounded-full bg-amber-50 px-4 py-1.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-200">
                            {t("jourj.locked.badge")}
                        </p>
                    </section>
                ) : isLoading || plan.isLoading ? (
                    <p className="text-center text-gray-500">{t("jourj.loading")}</p>
                ) : plan.isError || !plan.data ? (
                    <p className="text-center text-red-700" role="alert">
                        {getApiErrorMessage(plan.error, t("jourj.error"))}
                    </p>
                ) : (
                    <div className="space-y-8">
                        {daysLeft > PREVIEW_UNTIL_DAYS ? (
                            <div role="status" className="flex gap-3 rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
                                <CalendarClock className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" aria-hidden />
                                <div>
                                    <p className="font-semibold text-primary-dark">{t("jourj.preview_title")}</p>
                                    <p className="text-gray-700">{t("jourj.preview_days", { count: daysLeft })}</p>
                                </div>
                            </div>
                        ) : null}
                        <div className="space-y-3">
                            <p className="font-semibold text-primary-dark" aria-live="polite">
                                {t("jourj.progress", { done, total: steps.length })}
                            </p>
                            <div
                                className="h-2 overflow-hidden rounded-full bg-slate-200"
                                role="progressbar"
                                aria-valuenow={percent}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={t("jourj.progress_label")}
                            >
                                <div className="h-full rounded-full bg-secondary" style={{ width: `${percent}%` }} />
                            </div>
                            <AiContentNotice source={plan.data.source} />
                            {toggle.isError ? (
                                <p className="text-sm text-red-700" role="alert">
                                    {getApiErrorMessage(toggle.error, t("jourj.toggle_error"))}
                                </p>
                            ) : null}
                        </div>

                        {groupSteps(steps, now).map((group) => (
                            <section key={group.window} aria-labelledby={`jourj-${group.window}`}>
                                <h2 id={`jourj-${group.window}`} className="mb-3 font-heading text-xl font-bold text-primary-dark">
                                    {t(`jourj.windows.${group.window}`)}
                                </h2>
                                <ul className="space-y-3">
                                    {group.steps.map((step) => (
                                        <DepartureStepItem
                                            key={step.id}
                                            step={step}
                                            checked={step.checked}
                                            isPast={!departed && isPastStep(step.dueAt, now)}
                                            onToggle={() => toggle.mutate({ stepId: step.id, checked: !step.checked })}
                                        />
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
