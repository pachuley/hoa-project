/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'op-blue': '#192e4a',
        'op-cream': '#f7f5eb',
        'op-green': '#379957',
        'op-brown': '#b08e65',
        'op-grey': '#878584',
      },
    },
  },
  plugins: [],
}
