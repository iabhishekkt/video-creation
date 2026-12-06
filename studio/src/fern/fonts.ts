import { continueRender, delayRender, getRemotionEnvironment } from "remotion";
import { loadFont } from "@remotion/fonts";
import { resolveFernAsset } from "./stageMeta";

export const FERN_FONTS = {
  display: '"Barlow Condensed", "Arial Narrow", sans-serif',
  sans: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  mono: '"IBM Plex Mono", Consolas, ui-monospace, monospace',
};

let fontBootPromise: Promise<void> | null = null;

export const ensureFernFontsLoaded = (): Promise<void> => {
  if (fontBootPromise) return fontBootPromise;

  const env = getRemotionEnvironment();
  const handle = env.isRendering ? delayRender("fern-local-fonts") : null;

  fontBootPromise = Promise.all([
    loadFont({
      family: "Barlow Condensed",
      url: resolveFernAsset("fonts/BarlowCondensed-800.woff2"),
      weight: "800",
      format: "woff2",
      display: "swap",
    }),
    loadFont({
      family: "Barlow Condensed",
      url: resolveFernAsset("fonts/BarlowCondensed-900.woff2"),
      weight: "900",
      format: "woff2",
      display: "swap",
    }),
    loadFont({
      family: "Plus Jakarta Sans",
      url: resolveFernAsset("fonts/PlusJakartaSans-Latin.woff2"),
      weight: "400 800",
      format: "woff2",
      display: "swap",
    }),
    loadFont({
      family: "IBM Plex Mono",
      url: resolveFernAsset("fonts/IBMPlexMono-600.woff2"),
      weight: "600",
      format: "woff2",
      display: "swap",
    }),
  ])
    .then(() => {
      if (handle !== null) continueRender(handle);
    })
    .catch(() => {
      if (handle !== null) continueRender(handle);
    });

  return fontBootPromise;
};
