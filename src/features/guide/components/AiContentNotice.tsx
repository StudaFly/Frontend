import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { GuideSource } from "@/core/api/destinations";

/** Discreet notice shown when part of the guide was written with AI. */
export function AiContentNotice({ source }: { source: GuideSource }) {
    const { t } = useTranslation();
    if (source === "curated") return null;

    return (
        <p role="note" className="flex items-center gap-2 text-sm text-gray-500">
            <Sparkles className="h-4 w-4 shrink-0 text-secondary" aria-hidden />
            {t("ai_content.notice")}
        </p>
    );
}
