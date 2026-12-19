/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#17202E", soft: "#243044", muted: "#8A94A6" },
        paper: "#F5F6F4",
        line: "#DCE0DA",
        pine: { DEFAULT: "#0E6B5C", dark: "#0A5246", light: "#E3F0EC" },
        amber: { DEFAULT: "#C98A12", light: "#FBF1DC" },
        brick: { DEFAULT: "#B23B2A", light: "#F8E4E0" },
        slate: { 450: "#6B7486" },
      },
      fontFamily: {
        sans: ['"Public Sans Variable"', "system-ui", "sans-serif"],
        serif: ['"Newsreader Variable"', "Georgia", "serif"],
      },
      borderRadius: { DEFAULT: "6px" },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
