import { useTranslation } from "react-i18next";
import type { BudgetLifestyle } from "@/core/api/destinations";

const LIFESTYLES: readonly BudgetLifestyle[] = ["economy", "standard", "comfort"];

interface LifestyleSelectorProps {
    value: BudgetLifestyle;
    onChange: (lifestyle: BudgetLifestyle) => void;
}

/** Three-position segmented control (radio group) for the budget lifestyle. */
export function LifestyleSelector({ value, onChange }: LifestyleSelectorProps) {
    const { t } = useTranslation();

    return (
        <div
            role="radiogroup"
            aria-label={t("budget_lifestyle.label")}
            className="mx-auto grid max-w-md grid-cols-3 gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200"
        >
            {LIFESTYLES.map((lifestyle) => {
                const selected = lifestyle === value;
                return (
                    <button
                        key={lifestyle}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(lifestyle)}
                        className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light ${
                            selected ? "bg-primary-dark text-white" : "text-primary-dark hover:bg-gray-50"
                        }`}
                    >
                        {t(`budget_lifestyle.${lifestyle}`)}
                    </button>
                );
            })}
        </div>
    );
}
