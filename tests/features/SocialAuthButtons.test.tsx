import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SocialAuthButtons } from "@/features/auth/components/SocialAuthButtons";

// The Google, Apple and Microsoft flows themselves are covered by their own tests.
const signInWithGoogle = vi.hoisted(() => vi.fn());
vi.mock("@/features/auth/hooks/useGoogleSignIn", () => ({
    useGoogleSignIn: () => ({ signInWithGoogle, isLoading: false }),
}));
const signInWithApple = vi.hoisted(() => vi.fn());
vi.mock("@/features/auth/hooks/useAppleSignIn", () => ({
    useAppleSignIn: () => ({ signInWithApple, isLoading: false }),
}));
const microsoft = vi.hoisted(() => ({ signInWithMicrosoft: vi.fn(), isLoading: false }));
vi.mock("@/features/auth/hooks/useMicrosoftSignIn", () => ({
    useMicrosoftSignIn: () => microsoft,
}));

describe("SocialAuthButtons", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        microsoft.isLoading = false;
    });

    it("starts the Google sign-in", async () => {
        render(<SocialAuthButtons />);

        await userEvent.setup({ delay: null }).click(screen.getByRole("button", { name: /google/i }));

        expect(signInWithGoogle).toHaveBeenCalledTimes(1);
    });

    it("starts the Apple sign-in", async () => {
        render(<SocialAuthButtons />);

        await userEvent.setup({ delay: null }).click(screen.getByRole("button", { name: /apple/i }));

        expect(signInWithApple).toHaveBeenCalledTimes(1);
        expect(signInWithGoogle).not.toHaveBeenCalled();
    });

    it("starts the Microsoft sign-in", async () => {
        render(<SocialAuthButtons />);

        await userEvent.setup({ delay: null }).click(screen.getByRole("button", { name: /microsoft/i }));

        expect(microsoft.signInWithMicrosoft).toHaveBeenCalledTimes(1);
        expect(signInWithGoogle).not.toHaveBeenCalled();
        expect(signInWithApple).not.toHaveBeenCalled();
    });

    it("disables only the Microsoft button while its sign-in is pending", () => {
        microsoft.isLoading = true;
        render(<SocialAuthButtons />);

        const button = screen.getByRole("button", { name: /microsoft/i });
        expect(button).toBeDisabled();
        expect(button).toHaveAttribute("aria-busy", "true");
        expect(screen.getByRole("button", { name: /google/i })).toBeEnabled();
        expect(screen.getByRole("button", { name: /apple/i })).toBeEnabled();
    });
});
