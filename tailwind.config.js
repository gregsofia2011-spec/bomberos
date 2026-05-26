/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'inparques-red': '#b91c1c',
        'inparques-green': '#15803d',
      }
    },
  },
  plugins: [],
}