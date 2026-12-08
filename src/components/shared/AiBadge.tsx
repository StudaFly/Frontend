import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Small "AI" tag on an item written by the AI; the screen-reader text says to check official sources. */
export function AiBadge() {
    const { t } = useTranslation();
    const label = t("ai_content.badge_label");

    return (
        <span
            title={label}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary/15 px-2 py-0.5 text-xs font-semibold text-primary-dark"
        >
            <Sparkles className="h-3 w-3 text-secondary" aria-hidden />
            <span aria-hidden>{t("ai_content.badge")}</span>
            <span className="sr-only">{label}</span>
        </span>
    );
}
