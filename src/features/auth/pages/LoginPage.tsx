import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useSessionStore } from "@/core/auth/sessionStore";
import { login as apiLogin } from "@/core/api/auth";
import { getApiErrorMessage } from "@/core/api/errors";
import { homePath, safeRedirect } from "@/core/auth/home";
import { AuthSidePanel } from "../components/AuthSidePanel";
import { AuthDivider } from "../components/AuthDivider";
import { SocialAuthButtons } from "../components/SocialAuthButtons";
import { AuthPageHeader } from "../components/AuthPageHeader";
import { AuthFormField } from "../components/AuthFormField";
import { PasswordField } from "../components/PasswordField";

const SIDE_PANEL_IMAGE =
    "https://images.unsplash.com/photo-1752650143236-b028e8778b0e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080";

export default function LoginPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const redirect = safeRedirect(searchParams.get("redirect"));
    const { startSession } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const { data } = await apiLogin({ email, password });
            startSession(data.data, { remember });
            toast.success("Connexion réussie ! Bienvenue.");
            const user = useSessionStore.getState().user;
            const home = homePath(user, !data.data.mfaRequired);
            navigate(data.data.mfaRequired ? "/admin/mfa" : (redirect ?? home));
        } catch (err: unknown) {
            toast.error(getApiErrorMessage(err, "Email ou mot de passe incorrect"));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-background-light">
            {/* Form column */}
            <div className="flex w-full items-center justify-center p-6 lg:w-1/2 lg:p-12">
                <div className="w-full max-w-md">
                    <AuthPageHeader
                        title="Bon retour !"
                        subtitle="Connectez-vous pour continuer votre préparation"
                    />

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <AuthFormField
                            id="email"
                            label="Email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="votre.email@exemple.com"
                            icon={Mail}
                            required
                        />

                        <PasswordField
                            id="password"
                            label="Mot de passe"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        {/* Remember & Forgot */}
                        <div className="flex items-center justify-between">
                            <label className="flex cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={remember}
                                    onChange={(e) => setRemember(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-500 text-primary-light focus:ring-primary-light"
                                />
                                <span className="text-sm text-gray-600">Se souvenir de moi</span>
                            </label>
                            <a href="#" className="text-sm text-primary-light underline underline-offset-2 transition-colors hover:text-primary-dark">
                                Mot de passe oublié ?
                            </a>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full rounded-lg bg-secondary py-3 font-bold text-primary-dark transition-colors hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? "Connexion..." : "Se connecter"}
                        </button>

                        <AuthDivider label="Ou continuer avec" />
                        <SocialAuthButtons />
                    </form>

                    <p className="mt-8 text-center text-gray-600">
                        Pas encore de compte ?{" "}
                        <Link to={redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : "/register"} className="font-semibold text-primary-light underline underline-offset-2 transition-colors hover:text-primary-dark">
                            Créer un compte
                        </Link>
                    </p>
                </div>
            </div>

            {/* Decorative column */}
            <AuthSidePanel
                title="Reprenez votre parcours là où vous l'aviez laissé"
                subtitle="Votre timeline personnalisée vous attend"
                imageUrl={SIDE_PANEL_IMAGE}
                imageAlt="Étudiant heureux"
            />
        </div>
    );
}
