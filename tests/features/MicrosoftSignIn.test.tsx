import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/contexts/AuthProvider";
import i18n from "@/core/i18n";
import LoginPage from "@/features/auth/pages/LoginPage";
import { tokenStorage } from "@/core/auth/tokenStorage";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/core/api/auth", () => ({ login: vi.fn(), logout: vi.fn(), oauthMicrosoft: vi.fn() }));
vi.mock("@/core/auth/microsoftIdentity", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/core/auth/microsoftIdentity")>();
    return {
        ...actual,
        MICROSOFT_CLIENT_ID: "entra-client-id",
        loadMicrosoftIdentity: vi.fn().mockResolvedValue({}),
        requestMicrosoftIdToken: vi.fn(),
    };
});
import { oauthMicrosoft } from "@/core/api/auth";
import {
    MicrosoftPopupBlockedError,
    MicrosoftSignInCancelledError,
    requestMicrosoftIdToken,
} from "@/core/auth/microsoftIdentity";

const API_USER = { id: "u1", email: "lucas@contoso.com", name: "Lucas Martin", role: "student" };

function authResponse(isNewUser: boolean) {
    return {
        data: { data: { accessToken: "a", refreshToken: "r", isNewUser, user: API_USER }, message: "OK" },
    } as Awaited<ReturnType<typeof oauthMicrosoft>>;
}

function apiError(status: number, code: string, message: string) {
    return new AxiosError(String(status), "ERR", undefined, undefined, {
        status,
        statusText: "Error",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { error: { code, message } },
    });
}

function renderLogin() {
    return render(
        <AuthProvider>
            <MemoryRouter initialEntries={["/login"]}>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/dashboard" element={<p>dashboard</p>} />
                    <Route path="/mobility/new" element={<p>new mobility</p>} />
                </Routes>
            </MemoryRouter>
        </AuthProvider>
    );
}

async function clickMicrosoft() {
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: /microsoft/i }));
}

describe("Microsoft sign-in", () => {
    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
        vi.clearAllMocks();
    });

    it("sends the ID token and opens the dashboard for an existing user", async () => {
        vi.mocked(requestMicrosoftIdToken).mockResolvedValue("microsoft-id-token");
        vi.mocked(oauthMicrosoft).mockResolvedValue(authResponse(false));
        renderLogin();

        await clickMicrosoft();

        expect(await screen.findByText("dashboard")).toBeInTheDocument();
        expect(oauthMicrosoft).toHaveBeenCalledWith({ idToken: "microsoft-id-token" });
        expect(tokenStorage.getAccessToken()).toBe("a");
        expect(tokenStorage.getRefreshToken()).toBe("r");
        expect(toast.success).toHaveBeenCalledWith(i18n.t("auth.login.success"));
    });

    it("sends a new user to the mobility creation", async () => {
        vi.mocked(requestMicrosoftIdToken).mockResolvedValue("microsoft-id-token");
        vi.mocked(oauthMicrosoft).mockResolvedValue(authResponse(true));
        renderLogin();

        await clickMicrosoft();

        expect(await screen.findByText("new mobility")).toBeInTheDocument();
        expect(toast.success).toHaveBeenCalledWith(i18n.t("auth.microsoft.welcome_new"));
    });

    it("stays silent when the popup is closed", async () => {
        vi.mocked(requestMicrosoftIdToken).mockRejectedValue(new MicrosoftSignInCancelledError());
        renderLogin();

        await clickMicrosoft();

        await waitFor(() => expect(screen.getByRole("button", { name: /microsoft/i })).toBeEnabled());
        expect(oauthMicrosoft).not.toHaveBeenCalled();
        expect(toast.error).not.toHaveBeenCalled();
        expect(tokenStorage.hasSession()).toBe(false);
    });

    it("explains an unverified school account email", async () => {
        vi.mocked(requestMicrosoftIdToken).mockResolvedValue("microsoft-id-token");
        vi.mocked(oauthMicrosoft).mockRejectedValue(
            apiError(401, "OAUTH_EMAIL_NOT_VERIFIED", "The email address of this Microsoft account is not verified")
        );
        renderLogin();

        await clickMicrosoft();

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith(i18n.t("auth.microsoft.email_not_verified"))
        );
        expect(i18n.t("auth.microsoft.email_not_verified")).toMatch(/compte scolaire/);
        expect(tokenStorage.hasSession()).toBe(false);
    });

    it("shows the API error message", async () => {
        vi.mocked(requestMicrosoftIdToken).mockResolvedValue("microsoft-id-token");
        vi.mocked(oauthMicrosoft).mockRejectedValue(apiError(401, "UNAUTHORIZED", "Invalid Microsoft token"));
        renderLogin();

        await clickMicrosoft();

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Invalid Microsoft token"));
        expect(tokenStorage.hasSession()).toBe(false);
    });

    it("explains a blocked popup", async () => {
        vi.mocked(requestMicrosoftIdToken).mockRejectedValue(new MicrosoftPopupBlockedError());
        renderLogin();

        await clickMicrosoft();

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith(i18n.t("auth.microsoft.popup_blocked")));
        expect(oauthMicrosoft).not.toHaveBeenCalled();
    });

    it("disables the button while the sign-in is pending", async () => {
        let resolveToken!: (token: string) => void;
        vi.mocked(requestMicrosoftIdToken).mockReturnValue(new Promise((resolve) => (resolveToken = resolve)));
        vi.mocked(oauthMicrosoft).mockResolvedValue(authResponse(false));
        renderLogin();

        await clickMicrosoft();

        const button = screen.getByRole("button", { name: /microsoft/i });
        expect(button).toBeDisabled();
        expect(button).toHaveAttribute("aria-busy", "true");
        resolveToken("microsoft-id-token");
        expect(await screen.findByText("dashboard")).toBeInTheDocument();
    });
});
