export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Sora', 'sans-serif'],
      },
      colors: {
        border: '#e5e7eb', // ✅ REQUIRED FIX
      },
    },
  },
  plugins: [],
}