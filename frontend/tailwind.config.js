/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sidebar: '#1e3a5f',
        'sidebar-hover': '#2a4f80',
        'sidebar-active': '#3a6ea5',
      },
    },
  },
  plugins: [],
}
