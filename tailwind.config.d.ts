import type { Config } from "tailwindcss";

declare const config: Config & {
    theme: {
        extend: {
            colors: {
                primary: { light: string; DEFAULT: string; dark: string };
                secondary: { DEFAULT: string };
                background: { light: string; DEFAULT: string };
                success: string;
                danger: string;
                warning: string;
            };
        };
    };
};
export default config;
