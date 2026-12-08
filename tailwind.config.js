/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          light: "#33518A",
          DEFAULT: "#213458",
          dark: "#213458", // as requested
        },
        secondary: {
          DEFAULT: "#FFCB5C",
        },
        background: {
          light: "#F9FAFB",
          DEFAULT: "#F9FAFB",
        },
        // Darker than Tailwind's 500 shades so text and white-on-fill reach 4.5:1 (WCAG AA).
        success: "#15803D",
        danger: "#B91C1C",
        warning: "#B45309",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        heading: ["Montserrat", "sans-serif"],
      },
    },
  },
  plugins: [],
};
