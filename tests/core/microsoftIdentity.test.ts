import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const msal = vi.hoisted(() => ({
    createStandardPublicClientApplication: vi.fn(),
    loginPopup: vi.fn(),
}));
vi.mock("@azure/msal-browser", () => ({
    createStandardPublicClientApplication: msal.createStandardPublicClientApplication,
}));

function msalError(errorCode: string) {
    return Object.assign(new Error(errorCode), { errorCode });
}

async function loadModule(clientId = "entra-client-id", tenantId?: string) {
    vi.resetModules();
    vi.stubEnv("VITE_MICROSOFT_CLIENT_ID", clientId);
    if (tenantId !== undefined) vi.stubEnv("VITE_MICROSOFT_TENANT_ID", tenantId);
    return import("@/core/auth/microsoftIdentity");
}

describe("microsoftIdentity", () => {
    beforeEach(() => {
        msal.loginPopup.mockReset().mockResolvedValue({ idToken: "microsoft-id-token" });
        msal.createStandardPublicClientApplication.mockReset().mockResolvedValue({ loginPopup: msal.loginPopup });
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it("opens the popup with the right config and resolves the ID token", async () => {
        const { requestMicrosoftIdToken } = await loadModule();

        await expect(requestMicrosoftIdToken()).resolves.toBe("microsoft-id-token");

        expect(msal.createStandardPublicClientApplication).toHaveBeenCalledWith({
            auth: {
                clientId: "entra-client-id",
                authority: "https://login.microsoftonline.com/common",
                redirectUri: window.location.origin,
            },
            cache: { cacheLocation: "sessionStorage" },
        });
        expect(msal.loginPopup).toHaveBeenCalledWith({
            scopes: ["openid", "profile", "email"],
            prompt: "select_account",
            overrideInteractionInProgress: true,
        });
    });

    it("uses the configured tenant", async () => {
        const { requestMicrosoftIdToken } = await loadModule("entra-client-id", "studafly.onmicrosoft.com");

        await requestMicrosoftIdToken();

        expect(msal.createStandardPublicClientApplication).toHaveBeenCalledWith(
            expect.objectContaining({
                auth: expect.objectContaining({
                    authority: "https://login.microsoftonline.com/studafly.onmicrosoft.com",
                }),
            }),
        );
    });

    it("creates the MSAL client only once", async () => {
        const { requestMicrosoftIdToken, loadMicrosoftIdentity } = await loadModule();

        await loadMicrosoftIdentity();
        await requestMicrosoftIdToken();
        await requestMicrosoftIdToken();

        expect(msal.createStandardPublicClientApplication).toHaveBeenCalledTimes(1);
        expect(msal.loginPopup).toHaveBeenCalledTimes(2);
    });

    it("retries the MSAL initialization after a failure", async () => {
        msal.createStandardPublicClientApplication.mockRejectedValueOnce(new Error("offline"));
        const { requestMicrosoftIdToken } = await loadModule();

        await expect(requestMicrosoftIdToken()).rejects.toThrow(/a échoué/);
        await expect(requestMicrosoftIdToken()).resolves.toBe("microsoft-id-token");
        expect(msal.createStandardPublicClientApplication).toHaveBeenCalledTimes(2);
    });

    it("rejects with a cancellation when the popup is closed", async () => {
        msal.loginPopup.mockRejectedValue(msalError("user_cancelled"));
        const { requestMicrosoftIdToken, MicrosoftSignInCancelledError } = await loadModule();

        await expect(requestMicrosoftIdToken()).rejects.toBeInstanceOf(MicrosoftSignInCancelledError);
    });

    it.each(["popup_window_error", "empty_window_error"])(
        "rejects with a popup-blocked error on %s",
        async (errorCode) => {
            msal.loginPopup.mockRejectedValue(msalError(errorCode));
            const { requestMicrosoftIdToken, MicrosoftPopupBlockedError, MicrosoftSignInCancelledError } =
                await loadModule();

            const promise = requestMicrosoftIdToken();

            await expect(promise).rejects.toBeInstanceOf(MicrosoftPopupBlockedError);
            await expect(promise).rejects.not.toBeInstanceOf(MicrosoftSignInCancelledError);
        },
    );

    it("rejects with a generic error for any other MSAL failure", async () => {
        msal.loginPopup.mockRejectedValue(msalError("interaction_in_progress"));
        const { requestMicrosoftIdToken, MicrosoftPopupBlockedError, MicrosoftSignInCancelledError } =
            await loadModule();

        const promise = requestMicrosoftIdToken();

        await expect(promise).rejects.toThrow(/a échoué/);
        await expect(promise).rejects.not.toBeInstanceOf(MicrosoftSignInCancelledError);
        await expect(promise).rejects.not.toBeInstanceOf(MicrosoftPopupBlockedError);
    });

    it("rejects when Microsoft returns no ID token", async () => {
        msal.loginPopup.mockResolvedValue({ idToken: "" });
        const { requestMicrosoftIdToken } = await loadModule();

        await expect(requestMicrosoftIdToken()).rejects.toThrow(/jeton/);
    });

    it("fails fast when Microsoft sign-in is not configured", async () => {
        const { requestMicrosoftIdToken, MicrosoftNotConfiguredError } = await loadModule("");

        await expect(requestMicrosoftIdToken()).rejects.toBeInstanceOf(MicrosoftNotConfiguredError);
        expect(msal.createStandardPublicClientApplication).not.toHaveBeenCalled();
        expect(msal.loginPopup).not.toHaveBeenCalled();
    });
});
