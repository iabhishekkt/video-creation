import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadSpace } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";

const jakarta = loadJakarta("normal", { weights: ["600", "700", "800"], subsets: ["latin"] });
const space = loadSpace("normal", { weights: ["700"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["700", "800"], subsets: ["latin"] });
const mont = loadMontserrat("normal", { weights: ["800", "900"], subsets: ["latin"] });

export const FONT_UI = jakarta.fontFamily;
export const FONT_DISPLAY = space.fontFamily;
export const FONT_MONO = mono.fontFamily;
export const FONT_CAPTION = mont.fontFamily;
