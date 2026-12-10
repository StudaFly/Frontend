/// <reference types="vite/client" />
// Microsoft sign-in with MSAL.js, popup mode: the backend verifies the ID token
// (audience = client ID of the Entra ID app registration, any tenant).
// https://learn.microsoft.com/entra/identity-platform/tutorial-v2-javascript-auth-code
import type { IPublicClientApplication } from "@azure/msal-browser";

const MICROSOFT_SCOPES = ["openid", "profile", "email"];
// MSAL error codes for a popup the user closed, and for one the browser refused to open.
const CANCEL_ERRORS = new Set(["user_cancelled"]);
const POPUP_BLOCKED_ERRORS = new Set(["popup_window_error", "empty_window_error"]);

/** Application (client) ID of the Entra ID app registration. */
export const MICROSOFT_CLIENT_ID: string = import.meta.env.VITE_MICROSOFT_CLIENT_ID ?? "";
/** "common": work/school accounts of any tenant + personal Microsoft accounts. */
export const MICROSOFT_TENANT_ID: string = import.meta.env.VITE_MICROSOFT_TENANT_ID || "common";
export const MICROSOFT_AUTHORITY = `https://login.microsoftonline.com/${MICROSOFT_TENANT_ID}`;

/** The user closed the popup: not an error worth showing. */
export class MicrosoftSignInCancelledError extends Error {
    constructor() {
        super("Connexion Microsoft annulée");
        this.name = "MicrosoftSignInCancelledError";
    }
}

/** The browser refused to open the popup. */
export class MicrosoftPopupBlockedError extends Error {
    constructor() {
        super("La fenêtre Microsoft a été bloquée");
        this.name = "MicrosoftPopupBlockedError";
    }
}

export class MicrosoftNotConfiguredError extends Error {
    constructor() {
        super("La connexion Microsoft n'est pas configurée.");
        this.name = "MicrosoftNotConfiguredError";
    }
}

let clientPromise: Promise<IPublicClientApplication> | null = null;

/**
 * Create and initialize the MSAL client once (MSAL is only downloaded here, out of the main
 * bundle). Called early (on mount) so the popup opens right on click.
 */
export function loadMicrosoftIdentity(): Promise<IPublicClientApplication> {
    clientPromise ??= import("@azure/msal-browser")
        .then(({ createStandardPublicClientApplication }) =>
            createStandardPublicClientApplication({
                auth: {
                    clientId: MICROSOFT_CLIENT_ID,
                    authority: MICROSOFT_AUTHORITY,
                    // Must be registered as a "Single-page application" redirect URI.
                    redirectUri: window.location.origin,
                },
                cache: { cacheLocation: "sessionStorage" },
            }),
        )
        .catch((err: unknown) => {
            clientPromise = null;
            throw err;
        });
    return clientPromise;
}

function errorCode(err: unknown): string {
    return typeof err === "object" && err !== null ? ((err as { errorCode?: string }).errorCode ?? "") : "";
}

/** Open the Microsoft popup and resolve with the ID token. */
export async function requestMicrosoftIdToken(): Promise<string> {
    if (!MICROSOFT_CLIENT_ID) throw new MicrosoftNotConfiguredError();

    let idToken: string;
    try {
        const client = await loadMicrosoftIdentity();
        ({ idToken } = await client.loginPopup({
            scopes: MICROSOFT_SCOPES,
            prompt: "select_account",
            // A popup closed or interrupted at the wrong moment can leave MSAL's "interaction in
            // progress" flag behind (sessionStorage), refusing every later sign-in in the tab.
            // The button is disabled while a sign-in runs, so a flag found on click is stale.
            overrideInteractionInProgress: true,
        }));
    } catch (err) {
        const code = errorCode(err);
        if (CANCEL_ERRORS.has(code)) throw new MicrosoftSignInCancelledError();
        if (POPUP_BLOCKED_ERRORS.has(code)) throw new MicrosoftPopupBlockedError();
        // The UI only shows a generic message: keep the MSAL error code for diagnosis.
        console.warn("Microsoft sign-in failed", code || err);
        throw new Error("La connexion Microsoft a échoué.");
    }

    if (!idToken) throw new Error("Microsoft n'a pas renvoyé de jeton d'identité.");
    return idToken;
}
