import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Card } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { getApiErrorMessage } from "@/core/api/errors";
import { updateMe } from "@/core/api/users";
import { API_LOCALES, DEFAULT_API_LOCALE, type ApiLocale } from "@/core/i18n/apiLocale";

export function ContentLanguageCard() {
    const { t } = useTranslation();
    const { user, updateUser } = useAuth();

    const save = useMutation({
        mutationFn: (locale: ApiLocale) => updateMe({ locale }),
        onSuccess: ({ data }) => {
            updateUser({ locale: data.data.locale });
            toast.success(t("profile.content_language.saved"));
        },
        onError: (err) => toast.error(getApiErrorMessage(err, t("profile.content_language.error"))),
    });

    if (!user) return null;
    const current = save.isPending ? save.variables : (user.locale ?? DEFAULT_API_LOCALE);

    return (
        <Card title={t("profile.content_language.title")}>
            <p className="text-sm text-gray-600">{t("profile.content_language.description")}</p>
            <div
                role="radiogroup"
                aria-label={t("profile.content_language.title")}
                className="mt-4 flex flex-wrap gap-2"
            >
                {API_LOCALES.map((locale) => {
                    const selected = current === locale;
                    return (
                        <button
                            key={locale}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={save.isPending}
                            onClick={() => {
                                if (!selected) save.mutate(locale);
                            }}
                            className={`min-h-11 rounded-lg border-2 px-4 py-2 font-semibold transition-colors disabled:opacity-60 ${
                                selected
                                    ? "border-secondary bg-secondary/10 text-primary-dark"
                                    : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                            }`}
                        >
                            {t(`profile.content_language.languages.${locale}`)}
                        </button>
                    );
                })}
            </div>
            <p className="mt-3 text-xs text-gray-500">{t("profile.content_language.tasks_note")}</p>
        </Card>
    );
}
