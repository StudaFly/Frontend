import { Mail } from "lucide-react";
import { AuthFormField } from "./AuthFormField";
import { PasswordField } from "./PasswordField";
import { AuthDivider } from "./AuthDivider";
import { SocialAuthButtons } from "./SocialAuthButtons";

interface RegisterStep1Props {
    formData: Record<string, string | boolean>;
    updateForm: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
    onSubmit: (e: React.FormEvent) => void;
}

export function RegisterStep1({ formData, updateForm, onSubmit }: RegisterStep1Props) {
    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <AuthFormField
                id="email"
                label="Email"
                type="email"
                value={formData.email as string}
                onChange={updateForm("email")}
                placeholder="votre.email@exemple.com"
                icon={Mail}
                required
            />

            <PasswordField
                id="password"
                label="Mot de passe"
                value={formData.password as string}
                onChange={updateForm("password")}
                required
            />

            <PasswordField
                id="confirmPassword"
                label="Confirmer le mot de passe"
                value={formData.confirmPassword as string}
                onChange={updateForm("confirmPassword")}
                required
            />

            {/* Terms */}
            <div className="flex items-start gap-2">
                <input
                    type="checkbox"
                    id="terms"
                    checked={formData.acceptTerms as boolean}
                    onChange={updateForm("acceptTerms")}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-gray-500 text-primary-light focus:ring-primary-light"
                    required
                />
                <label htmlFor="terms" className="text-sm text-gray-600">
                    J'accepte les{" "}
                    <a href="#" className="text-primary-light underline underline-offset-2 transition-colors hover:text-primary-dark">
                        conditions d'utilisation
                    </a>{" "}
                    et la{" "}
                    <a href="#" className="text-primary-light underline underline-offset-2 transition-colors hover:text-primary-dark">
                        politique de confidentialité
                    </a>
                </label>
            </div>

            <button
                type="submit"
                className="w-full rounded-lg bg-secondary py-3 font-bold text-primary-dark transition-colors hover:bg-secondary/80"
            >
                Continuer →
            </button>

            <AuthDivider label="Ou s'inscrire avec" />
            <SocialAuthButtons />
        </form>
    );
}
