import "./globals.css";
import localFont from "next/font/local";
import { DM_Serif_Display, Inter, JetBrains_Mono, Outfit, Sora, Space_Grotesk } from "next/font/google";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";

import { UserProvider } from "@/contexts/UserContext";
import { PresenceProvider } from "@/contexts/PresenceContext";
import { SoundPreferencesProvider } from "@/contexts/SoundPreferencesContext";
import QueryProvider from "@/providers/QueryProvider";
import HydrationMarker from "@/components/HydrationMarker";
import Toaster from "@/components/Toaster";
import ConfirmHost from "@/components/ConfirmHost";
import SessionSyncProvider from "@/components/SessionSyncProvider";
import { appBaseUrl } from "@/lib/seo";
config.autoAddCss = false;

const pomopalFont = localFont({
  src: "../../public/font.ttf",
  variable: "--font-pomopal",
  display: "swap",
});

// Timer fonts: self-hosted by Next, so they load on every device (unlike
// Georgia/Verdana, which Android and Linux don't have). preload:false — a file
// downloads only when a timer actually uses that font.
const inter = Inter({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-outfit" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-space-grotesk" });
const sora = Sora({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-sora" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-jetbrains-mono" });
const dmSerif = DM_Serif_Display({ subsets: ["latin"], display: "swap", preload: false, weight: "400", variable: "--font-dm-serif" });
const TIMER_FONT_VARS = [inter, outfit, spaceGrotesk, sora, jetbrainsMono, dmSerif]
  .map((f) => f.variable)
  .join(" ");

export const metadata = {
  metadataBase: new URL(appBaseUrl()),
  title: "Pomopal",
  description:
    "PomoPal is a FREE pomodoro timer app that helps students focus on their work by breaking it into intervals and reminding them to take breaks.",
  manifest: "/favicon_io/site.webmanifest",
  openGraph: {
    siteName: "Pomopal",
    type: "website",
    images: ["/assets/tomato.png"],
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport = {
  themeColor: "#111827",
  colorScheme: "dark",
};

const PREPAINT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem("pomopalActiveSpace")||"null");var c=s&&s.backgroundColor;if(typeof c==="string"&&/^#[0-9a-fA-F]{3,8}$/.test(c))document.documentElement.style.backgroundColor=c;}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`bg-gray-900 ${TIMER_FONT_VARS}`} suppressHydrationWarning>
      <head>
        {/* Paint the saved space background before any JS runs. */}
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
      </head>
      <body className={`${pomopalFont.className} ${pomopalFont.variable} min-h-dvh`}>
        <QueryProvider>
          <HydrationMarker />
          <UserProvider>
            <SoundPreferencesProvider>
              <PresenceProvider>
                <SessionSyncProvider />
                {children}
                <Toaster />
                <ConfirmHost />
              </PresenceProvider>
            </SoundPreferencesProvider>
          </UserProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
