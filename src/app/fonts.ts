import { Bricolage_Grotesque, IBM_Plex_Sans_Arabic, Instrument_Sans } from "next/font/google";
const title = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-title", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
// Only downloaded by the pages that contain Arabic. Chinese and Korean use the fonts of the device: web fonts would weigh several MB.
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600", "700"], variable: "--font-arabic", display: "swap", preload: false });
export const fonts = `${title.variable} ${body.variable} ${arabic.variable}`;
