/** @type {import('tailwindcss').Config} */
// Values come from CSS variables set at the app root (lib/theme.ts applyPalette).
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;

module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./features/**/*.{js,jsx,ts,tsx}",
    "./lib/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontSize: {
        xs: ["14px", { lineHeight: "20px" }],
        sm: ["16px", { lineHeight: "22px" }],
        base: ["18px", { lineHeight: "26px" }],
        lg: ["20px", { lineHeight: "28px" }],
        xl: ["22px", { lineHeight: "30px" }],
        "2xl": ["26px", { lineHeight: "34px" }],
        "3xl": ["32px", { lineHeight: "40px" }],
        "4xl": ["38px", { lineHeight: "46px" }],
      },
      colors: {
        ink: {
          DEFAULT: v("ink"),
          light: v("ink-light"),
          faint: v("ink-faint"),
        },
        surface: {
          DEFAULT: v("bg"),
          sidebar: v("sidebar"),
          hover: v("hover"),
          active: v("active"),
        },
        // Flat aliases: the code uses text-inkLight, text-inkFaint, border-border, bg-danger.
        inkLight: v("ink-light"),
        inkFaint: v("ink-faint"),
        border: v("border"),
        danger: "#d44c47",
        accent: v("accent"),
      },
    },
  },
  plugins: [],
};
