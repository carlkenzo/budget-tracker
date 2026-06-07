/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // JPCS-SACLI Chapter Official Colors
        'jpcs-blue': {
          DEFAULT: '#4FC3F7',  // Sky blue (primary)
          light: '#81D4FA',    // Light blue
          dark: '#0288D1',     // Dark blue
          50: '#E1F5FE',
          100: '#B3E5FC',
          200: '#81D4FA',
        },
        'jpcs-gray': {
          DEFAULT: '#6D6E71',  // Medium gray
          light: '#9E9E9E',    // Light gray
          dark: '#424242',     // Dark gray
          50: '#FAFAFA',
          100: '#F5F5F5',
          200: '#EEEEEE',
        },
        'jpcs-cyan': {
          DEFAULT: '#00BCD4',  // Cyan accent
          light: '#4DD0E1',
          dark: '#0097A7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'tech': '0 4px 20px -2px rgba(79, 195, 247, 0.3)',
      },
    },
  },
  plugins: [],
}
