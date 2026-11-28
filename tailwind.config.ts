import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FBF8F4", // warm white
        bone: "#F3ECE3", // soft sand surface
        ink: "#22201E", // charcoal
        mute: "#6B655E",
        line: "rgba(34,32,30,0.12)",
        accent: "#B4520F", // BCP orange, deepened for AA contrast on white text
        flame: "#F3711F", // logo orange — markers & highlights
        "flame-strong": "#B4520F",
        clay: "#B4520F",
        blush: "#E39A62",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: { label: "0.14em", wide: "0.3em" },
      maxWidth: { site: "1440px" },
      transitionTimingFunction: { soft: "cubic-bezier(0.22, 1, 0.36, 1)" },
    },
  },
  plugins: [],
};
export default config;
