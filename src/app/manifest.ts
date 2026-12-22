import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "کارا | گروه مهندسی و فناوری",
    short_name: "کارا",
    description: "راهکارهای یکپارچه مهندسی و فناوری",
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "fa",
    background_color: "#ffffff",
    theme_color: "#2957dd",
    icons: [{ src: "/mark.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
