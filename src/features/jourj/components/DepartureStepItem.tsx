import { useTranslation } from "react-i18next";
import type { DeparturePlanStep } from "@/core/api/mobilities";
import { EventCategoryBadge } from "@/features/timeline/components/EventCategoryBadge";
import { formatStepTime } from "../utils/stepWindows";

interface DepartureStepItemProps {
    step: DeparturePlanStep;
    checked: boolean;
    isPast: boolean;
    onToggle: (stepId: string) => void;
}

export function DepartureStepItem({ step, checked, isPast, onToggle }: DepartureStepItemProps) {
    const { t, i18n } = useTranslation();
    const inputId = `jourj-step-${step.id}`;

    return (
        <li
            className={`flex gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 ${isPast && !checked ? "opacity-70" : ""}`}
            data-past={isPast || undefined}
        >
            <input
                id={inputId}
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(step.id)}
                className="mt-1 h-6 w-6 shrink-0 cursor-pointer accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            />
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <time dateTime={step.dueAt} className="font-semibold text-primary">
                        {formatStepTime(step.dueAt, i18n.language)}
                    </time>
                    <EventCategoryBadge category={step.category} />
                    {isPast && !checked ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            {t("jourj.past")}
                        </span>
                    ) : null}
                </div>
                <label htmlFor={inputId} className="mt-1 block cursor-pointer">
                    <span className={`block font-heading text-lg font-semibold text-primary-dark ${checked ? "line-through decoration-2" : ""}`}>
                        {step.title}
                    </span>
                    <span className="mt-1 block text-gray-600">{step.description}</span>
                </label>
            </div>
        </li>
    );
}
