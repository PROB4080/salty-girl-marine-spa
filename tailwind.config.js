/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        salt: '#EFE9DD',
        brine: '#E3DACA',
        ink: '#16201D',
        kelp: '#2F3B2C',
        buoy: '#E4572E',
        flag: '#F2B134',
        reef: '#1E5A5B',
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', 'Impact', 'sans-serif'],
        body: ['"Work Sans"', 'system-ui', 'sans-serif'],
        log: ['"Courier Prime"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
