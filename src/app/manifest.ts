import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VaultKeep — Home Warranty Vault",
    short_name: "VaultKeep",
    description: "Your appliances and important documents, together.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8f7",
    theme_color: "#153f3d",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
