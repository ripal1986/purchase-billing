export default function manifest() {
  return {
    name: "Darshan Seeds Billing App",
    short_name: "Darshan Billing",
    description: "દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ — ખરીદી, પેમેન્ટ અને રોજમેળ બિલિંગ એપ",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAF6",
    theme_color: "#2E7D32",
    icons: [
      {
        src: "/icon.png",
        sizes: "1024x1024",
        type: "image/png",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  };
}
