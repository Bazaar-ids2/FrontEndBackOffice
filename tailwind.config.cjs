/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{html,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      borderWidth: { '3': '3px' },
      fontFamily: {
        "HTML-to-figma-inter-11-regular":
          "var(--HTML-to-figma-inter-11-regular-font-family)",
        "HTML-to-figma-inter-11-regular-strikethrough":
          "var(--HTML-to-figma-inter-11-regular-strikethrough-font-family)",
        "HTML-to-figma-inter-11-semi-bold":
          "var(--HTML-to-figma-inter-11-semi-bold-font-family)",
        "HTML-to-figma-inter-12-medium":
          "var(--HTML-to-figma-inter-12-medium-font-family)",
        "HTML-to-figma-inter-12-regular":
          "var(--HTML-to-figma-inter-12-regular-font-family)",
        "HTML-to-figma-inter-13-medium":
          "var(--HTML-to-figma-inter-13-medium-font-family)",
        "HTML-to-figma-inter-13-regular":
          "var(--HTML-to-figma-inter-13-regular-font-family)",
        "HTML-to-figma-inter-15-bold":
          "var(--HTML-to-figma-inter-15-bold-font-family)",
        "HTML-to-figma-inter-16-regular":
          "var(--HTML-to-figma-inter-16-regular-font-family)",
        "HTML-to-figma-inter-22-extra-bold":
          "var(--HTML-to-figma-inter-22-extra-bold-font-family)",
        "HTML-to-figma-inter-28-semi-bold":
          "var(--HTML-to-figma-inter-28-semi-bold-font-family)",
        "inter-bold": "var(--inter-bold-font-family)",
        "inter-bold-upper": "var(--inter-bold-upper-font-family)",
        "inter-regular": "var(--inter-regular-font-family)",
        "single-line-body-base": "var(--single-line-body-base-font-family)",
      },
      boxShadow: {
        "HTML-to-figma-drop-shadow0": "var(--HTML-to-figma-drop-shadow0)",
      },
    },
  },
  plugins: [],
};
