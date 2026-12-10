import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { oauthMicrosoft } from "@/core/api/auth";
import { getApiErrorCode, getApiErrorMessage } from "@/core/api/errors";
import {
    MICROSOFT_CLIENT_ID,
    MicrosoftNotConfiguredError,
    MicrosoftPopupBlockedError,
    MicrosoftSignInCancelledError,
    loadMicrosoftIdentity,
    requestMicrosoftIdToken,
} from "@/core/auth/microsoftIdentity";

interface UseMicrosoftSignInReturn {
    signInWithMicrosoft: () => Promise<void>;
    isLoading: boolean;
}

export function useMicrosoftSignIn(): UseMicrosoftSignInReturn {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { startSession } = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    // Initialize MSAL early so the popup opens directly on click (not blocked).
    useEffect(() => {
        if (MICROSOFT_CLIENT_ID) loadMicrosoftIdentity().catch(() => undefined);
    }, []);

    const errorMessage = useCallback(
        (err: unknown): string => {
            if (getApiErrorCode(err) === "OAUTH_EMAIL_NOT_VERIFIED") return t("auth.microsoft.email_not_verified");
            if (err instanceof MicrosoftPopupBlockedError) return t("auth.microsoft.popup_blocked");
            if (err instanceof MicrosoftNotConfiguredError) return t("auth.microsoft.not_configured");
            return getApiErrorMessage(err, t("auth.microsoft.failed"));
        },
        [t],
    );

    const signInWithMicrosoft = useCallback(async () => {
        setIsLoading(true);
        try {
            const idToken = await requestMicrosoftIdToken();
            const { data } = await oauthMicrosoft({ idToken });
            startSession(data.data);
            if (data.data.isNewUser) {
                toast.success(t("auth.microsoft.welcome_new"));
                navigate("/mobility/new");
            } else {
                toast.success(t("auth.login.success"));
                navigate("/dashboard");
            }
        } catch (err: unknown) {
            if (err instanceof MicrosoftSignInCancelledError) return;
            toast.error(errorMessage(err));
        } finally {
            setIsLoading(false);
        }
    }, [errorMessage, navigate, startSession, t]);

    return { signInWithMicrosoft, isLoading };
}
