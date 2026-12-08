import { describe, expect, it } from "vitest";
import type { RouteObject } from "react-router-dom";
import { router } from "@/router";
import { getNavPath } from "@/components/shared/NavConstants";

function findParent(routes: RouteObject[], path: string): RouteObject | undefined {
    for (const route of routes) {
        if (route.children?.some((child) => child.path === path)) return route;
        const found = route.children && findParent(route.children, path);
        if (found) return found;
    }
    return undefined;
}

describe("Jour J route", () => {
    it("is a student page reached from the navigation", () => {
        const parent = findParent(router.routes, "/jourj");

        expect(getNavPath("jourj")).toBe("/jourj");
        expect(parent?.element).toBeTruthy();
        expect((parent?.element as { props: { accountTypes: string[] } }).props.accountTypes).toEqual(["student"]);
    });
});
