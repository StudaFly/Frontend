import { useTranslation } from "react-i18next";
import { getApiErrorMessage } from "@/core/api/errors";

interface TipsSectionProps {
    title: string;
    tips: string[] | undefined;
    isLoading: boolean;
    error: unknown;
}

/** A titled list of tips; renders nothing when there is no tip. */
export function TipsSection({ title, tips, isLoading, error }: TipsSectionProps) {
    const { t } = useTranslation();

    if (isLoading) return <p className="text-sm text-gray-400">{t("ai_content.loading")}</p>;
    if (error) {
        return (
            <p className="text-sm text-red-500" role="alert">
                {getApiErrorMessage(error, t("ai_content.error"))}
            </p>
        );
    }
    if (!tips?.length) return null;

    return (
        <section className="rounded-xl bg-white p-5 ring-1 ring-slate-100" aria-label={title}>
            <h3 className="font-bold text-primary-dark">{title}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700">
                {tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                ))}
            </ul>
        </section>
    );
}
