import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Obioma — pattern drafting for tailors",
    short_name: "Obioma",
    description: "Measurements in, printable cutting guide out. Works offline.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#f7f4ee",
    orientation: "any",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
