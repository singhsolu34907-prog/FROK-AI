/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101114",
        surface: "#191B20",
        panel: "#1E2128",
        accent: "#8B5CF6",
        accentsoft: "#A78BFA",
        mint: "#5EEAD4",
        fog: "#F8FAFC",
        muted: "#9CA3AF",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        panel: "0 24px 64px rgba(0,0,0,0.55), 0 4px 16px rgba(0,0,0,0.4)",
      },
    },
  },
  plugins: [],
};
