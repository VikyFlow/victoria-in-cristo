/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#DCE6DC",
        deepblack: "#F7F5EF",
        warm: "#242724",
        gold: "#193C3A",
        violetdeep: "#DCE6DC",
        ink: "#242724",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Lora", "Georgia", "serif"],
      },
      boxShadow: {
        glow: "0 18px 70px rgba(217, 181, 111, 0.18)",
      },
    },
  },
  plugins: [],
};
