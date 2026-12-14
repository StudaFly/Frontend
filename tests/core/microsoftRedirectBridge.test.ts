import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isMicrosoftPopupResponse, startApp } from "@/core/auth/microsoftRedirectBridge";

const bridge = vi.hoisted(() => ({ broadcastResponseToMainFrame: vi.fn() }));
vi.mock("@azure/msal-browser/redirect-bridge", () => bridge);

/** State as MSAL builds it: "<base64url JSON {id, meta}>|<user state>". */
function msalState(interactionType = "popup"): string {
    const json = JSON.stringify({ id: "0193b6f4-msal-request-id", meta: { interactionType } });
    return `${btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}|`;
}

function setUrl(url: string) {
    window.history.replaceState(null, "", url);
}

// jsdom does not implement window.closed (a popup closed by MSAL reads true).
function setWindowClosed(closed: boolean) {
    Object.defineProperty(window, "closed", { value: closed, configurable: true });
}

describe("isMicrosoftPopupResponse", () => {
    it.each([
        ["fragment (MSAL default)", { hash: `#code=abc&state=${encodeURIComponent(msalState())}`, search: "" }],
        ["query", { hash: "", search: `?code=abc&state=${encodeURIComponent(msalState())}` }],
        ["error response", { hash: `#error=access_denied&state=${encodeURIComponent(msalState())}`, search: "" }],
    ])("detects an MSAL popup response in the %s", (_, location) => {
        expect(isMicrosoftPopupResponse(location)).toBe(true);
    });

    it.each([
        ["no response", { hash: "", search: "" }],
        ["an app query string", { hash: "", search: "?redirect=/dashboard" }],
        ["another provider's code and state", { hash: "", search: "?code=abc&state=5f2b9c0e1d7a" }],
        ["a state that is base64 but not MSAL", { hash: "", search: `?code=abc&state=${btoa('{"foo":1}')}` }],
        ["an MSAL state without code nor error", { hash: `#state=${encodeURIComponent(msalState())}`, search: "" }],
        ["an MSAL redirect (not popup) response", { hash: `#code=abc&state=${encodeURIComponent(msalState("redirect"))}`, search: "" }],
    ])("ignores %s", (_, location) => {
        expect(isMicrosoftPopupResponse(location)).toBe(false);
    });
});

describe("startApp", () => {
    beforeEach(() => {
        bridge.broadcastResponseToMainFrame.mockReset().mockResolvedValue(undefined);
    });

    afterEach(() => {
        Reflect.deleteProperty(window, "closed");
        setUrl("/");
    });

    it("renders the app on a normal page without loading the bridge", async () => {
        setUrl("/login?redirect=/dashboard");
        const renderApp = vi.fn();

        await startApp(renderApp);

        expect(renderApp).toHaveBeenCalledTimes(1);
        expect(bridge.broadcastResponseToMainFrame).not.toHaveBeenCalled();
    });

    it("renders the app for another provider's ?code=&state= redirect, untouched", async () => {
        setUrl("/?code=abc&state=5f2b9c0e1d7a");
        const renderApp = vi.fn();

        await startApp(renderApp);

        expect(renderApp).toHaveBeenCalledTimes(1);
        expect(bridge.broadcastResponseToMainFrame).not.toHaveBeenCalled();
        expect(window.location.search).toBe("?code=abc&state=5f2b9c0e1d7a");
    });

    it("hands an MSAL popup response to the opener without rendering the app", async () => {
        setUrl(`/#code=abc&state=${encodeURIComponent(msalState())}`);
        setWindowClosed(true);
        const renderApp = vi.fn();

        await startApp(renderApp);

        expect(bridge.broadcastResponseToMainFrame).toHaveBeenCalledTimes(1);
        expect(renderApp).not.toHaveBeenCalled();
    });

    it("falls back to rendering the app when the bridge rejects", async () => {
        setUrl(`/#code=abc&state=${encodeURIComponent(msalState())}`);
        bridge.broadcastResponseToMainFrame.mockRejectedValue(new Error("unable_to_parse_state"));
        const renderApp = vi.fn();

        await startApp(renderApp);

        expect(bridge.broadcastResponseToMainFrame).toHaveBeenCalledTimes(1);
        expect(renderApp).toHaveBeenCalledTimes(1);
    });

    it("renders the app when the window could not be closed", async () => {
        setUrl(`/#code=abc&state=${encodeURIComponent(msalState())}`);
        setWindowClosed(false);
        const renderApp = vi.fn();

        await startApp(renderApp);

        expect(bridge.broadcastResponseToMainFrame).toHaveBeenCalledTimes(1);
        expect(renderApp).toHaveBeenCalledTimes(1);
    });
});
