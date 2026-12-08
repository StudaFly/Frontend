import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

export type PremiumAiHintKind = "guide" | "budget" | "daily_tip";

/** One discreet line telling a free account that AI content exists for this screen with Premium. */
export function PremiumAiHint({ kind, className = "" }: { kind: PremiumAiHintKind; className?: string }) {
    const { t } = useTranslation();
    return (
        <p className={`flex items-center gap-2 text-xs text-gray-500 ${className}`}>
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden />
            {t(`ai_content.premium_hint.${kind}`)}
        </p>
    );
}
