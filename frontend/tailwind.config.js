/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'luxury-black': '#000000',
        'luxury-white': '#FFFFFF',
        'luxury-red': '#FF0000',
        'luxury-gray': '#1A1A1A',
        'luxury-dark': '#0A0A0A',
      },
      fontFamily: {
        'sans': ['Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
        'display': ['Montserrat', 'sans-serif'],
      },
      animation: {
        'swipe-right': 'swipeRight 0.5s ease-out',
        'swipe-left': 'swipeLeft 0.5s ease-out',
        'swipe-up': 'swipeUp 0.5s ease-out',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        swipeRight: {
          '0%': { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
          '100%': { transform: 'translateX(200px) rotate(20deg)', opacity: 0 },
        },
        swipeLeft: {
          '0%': { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
          '100%': { transform: 'translateX(-200px) rotate(-20deg)', opacity: 0 },
        },
        swipeUp: {
          '0%': { transform: 'translateY(0)', opacity: 1 },
          '100%': { transform: 'translateY(-200px)', opacity: 0 },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
}