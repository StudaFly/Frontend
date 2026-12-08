import type { ApiUser } from "@/core/api/users";
import type { User } from "./AuthContext";

/** Merge the backend user (source of truth for identity) with local-only profile fields. */
export function toSessionUser(apiUser: ApiUser, previous?: User | null): User {
    const [firstName = "", ...rest] = apiUser.name.trim().split(/\s+/);
    const keepImage = previous?.avatarType === "image" && !!previous.avatar;
    return {
        ...previous,
        id: apiUser.id,
        role: apiUser.role,
        accountType: apiUser.accountType ?? "student",
        orgRole: apiUser.orgRole ?? null,
        organization: apiUser.organization ?? null,
        premium: apiUser.premium,
        mfaEnabled: apiUser.mfaEnabled ?? false,
        email: apiUser.email,
        phone: apiUser.phone,
        locale: apiUser.locale ?? null,
        firstName,
        lastName: rest.join(" "),
        avatar: keepImage ? previous.avatar : (apiUser.avatarEmoji ?? previous?.avatar ?? null),
        avatarType: keepImage ? "image" : "emoji",
    };
}
