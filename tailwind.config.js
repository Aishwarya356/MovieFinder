/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'dm-sans': ['"DM Sans"', 'sans-serif'], // this is your custom font
        'bebas': ['"Bebas Neue"', 'sans-serif'],
      },
      colors: {
        primary: '#030014', // optional, if you want to use bg-primary
      },
    },
  },
  plugins: [],
}
