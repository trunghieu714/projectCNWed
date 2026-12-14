/** @type {import('tailwindcss').Config} */
const colors = require("./src/theme/colors.json");

module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ui: colors.ui,
      },
      boxShadow: {
        card: "0 2px 4px -2px rgb(15 23 42 / 0.10), 0 8px 22px -16px rgb(15 23 42 / 0.22)",
        pop: "0 24px 48px -20px rgb(15 23 42 / 0.34)",
      },
      keyframes: {
        "slide-up": { "0%": { transform: "translateY(100%)" }, "100%": { transform: "translateY(0)" } },
        "fade-in": { "0%": { opacity: 0 }, "100%": { opacity: 1 } },
        "like-pop": { "0%,100%": { transform: "scale(1)" }, "50%": { transform: "scale(1.35)" } },
      },
      animation: {
        "slide-up": "slide-up 0.35s ease-out",
        "fade-in": "fade-in 0.2s ease-out",
        "like-pop": "like-pop 0.3s ease-out",
      },
    }
  },
  plugins: [],
}
