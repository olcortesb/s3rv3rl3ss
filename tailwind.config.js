/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  safelist: [
    'bg-green-100', 'text-green-700',
    'bg-blue-100', 'text-blue-700',
    'bg-purple-100', 'text-purple-700',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
