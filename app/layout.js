import "@fontsource/russo-one/400.css";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/700.css";
import "./globals.css";
import { SoundHost } from "../components/sound";

export const metadata = {
  title: "Main Sama Axac",
  description: "Mini game buat mabar: catur, sumo, dan balapan.",
};

export const viewport = { viewportFit: "cover" };

// Runs before paint so the saved theme does not flash.
const boot = `try{var t=localStorage.getItem("tema");if(t!=="terang"&&t!=="gelap")t=matchMedia("(prefers-color-scheme: light)").matches?"terang":"gelap";document.documentElement.dataset.theme=t;var g=localStorage.getItem("gaya");if(["kaca","neon","kertas","retro"].indexOf(g)>=0)document.documentElement.dataset.gaya=g;var h=localStorage.getItem("hemat"),n=navigator;if(h==="on"||(h!=="off"&&((n.deviceMemory&&n.deviceMemory<=4)||(n.hardwareConcurrency&&n.hardwareConcurrency<=4))))document.documentElement.dataset.perf="lite";var v=localStorage.getItem("tampilan"),lite=document.documentElement.dataset.perf==="lite";document.documentElement.dataset.view=v==="2d"?"2d":v==="3d"?"3d":lite?"2d":"3d";if(localStorage.getItem("gerak")==="off"||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.motion="off"}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="id" data-theme="gelap" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}<SoundHost /></body>
    </html>
  );
}
