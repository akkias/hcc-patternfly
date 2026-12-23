import { Red_Hat_Display, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";

const text = Red_Hat_Text({ subsets: ["latin"], variable: "--font-rh-text", display: "swap" });
const display = Red_Hat_Display({ subsets: ["latin"], variable: "--font-rh-display", display: "swap" });
const mono = Red_Hat_Mono({ subsets: ["latin"], variable: "--font-rh-mono", display: "swap" });

export const fontVars = `${text.variable} ${display.variable} ${mono.variable}`;
