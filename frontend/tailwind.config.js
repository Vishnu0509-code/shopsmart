/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        silver: {
          pearl: "#FAFAF9",
          platinum: "#E5E7EB",
          soft: "#D1D5DB",
          mist: "#F1F2F3",
          cloud: "#FFFFFF",
          graphite: "#374151",
          charcoal: "#1F2937",
          muted: "#6B7280",
          metallic: "#A1A1AA",
          champagne: "#C5A880",
          sage: "#84A98C",
        },
        brand: {
          bg: "#FAFAF9",
          surface: "#FFFFFF",
          text: "#1F2937",
          secondary: "#6B7280",
          accent: "#374151",
          accentHover: "#1F2937",
          platinum: "#E5E7EB",
          silver: "#D1D5DB",
          mist: "#F1F2F3",
          success: "#16A34A",
          warning: "#D97706",
          danger: "#DC2626",
          border: "#E5E7EB",
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      backgroundImage: {
        'silver-gradient': 'linear-gradient(135deg, #FFFFFF 0%, #F1F2F3 45%, #D1D5DB 100%)',
        'silver-card': 'linear-gradient(180deg, #FFFFFF 0%, #FAFAF9 100%)',
        'silver-metallic': 'linear-gradient(135deg, #F3F4F6 0%, #E5E7EB 50%, #D1D5DB 100%)',
        'graphite-btn': 'linear-gradient(180deg, #374151 0%, #1F2937 100%)',
        'graphite-btn-hover': 'linear-gradient(180deg, #1F2937 0%, #111827 100%)',
      },
      boxShadow: {
        'silver-sm': '0 1px 3px 0 rgba(0, 0, 0, 0.03), 0 1px 2px -1px rgba(0, 0, 0, 0.02)',
        'silver-md': '0 4px 12px -2px rgba(0, 0, 0, 0.04), 0 2px 4px -2px rgba(0, 0, 0, 0.02)',
        'silver-lg': '0 10px 25px -3px rgba(0, 0, 0, 0.06), 0 4px 6px -4px rgba(0, 0, 0, 0.03)',
        'silver-hover': '0 8px 20px -4px rgba(0, 0, 0, 0.06), 0 4px 8px -2px rgba(0, 0, 0, 0.02)',
        'silver-glow': '0 0 15px rgba(209, 213, 219, 0.4)',
      }
    },
  },
  plugins: [],
}
