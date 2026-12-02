/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  safelist: [
    'bg-yellow-200',
    'bg-green-200',
    'bg-red-200',
    'ring-yellow-500',
    'ring-green-500',
    'ring-red-500',
  ],
  plugins: [],
}
