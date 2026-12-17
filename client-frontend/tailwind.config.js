/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          50: '#14231d',
          100: '#1b2a25',
          200: '#34433c',
          300: '#48564f',
          400: '#5b6b63',
          500: '#66746d',
          600: '#d1d8d2',
          700: '#e0e6e0',
          800: '#ebefeb',
          900: '#fbfcf9',
          950: '#f4f6f1'
        },
        primary: {
          50: '#eaf7f1',
          100: '#d3efe2',
          500: '#16845f',
          600: '#0f7654',
          700: '#0a6045'
        },
      },
    },
  },
  plugins: [],
}
