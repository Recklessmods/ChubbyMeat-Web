/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [
    function ({ addVariant, e }) {
      addVariant('midnight', ({ container }) => {
        container.walkRules((rule) => {
          rule.selector = `html.midnight ${rule.selector}`;
        });
      });
      addVariant('light', ({ container }) => {
        container.walkRules((rule) => {
          rule.selector = `html.light ${rule.selector}`;
        });
      });
    },
  ],
};
