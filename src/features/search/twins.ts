import type { Reference } from "../../types";

const SIDE = 8;
const TOLERANCE = 0.15;
const PATIENCE_MS = 2500;

type Fingerprint = { colors: number[]; contrast: number } | null;

const fingerprints = new WeakMap<Reference, Promise<Fingerprint>>();

export async function withoutTwins(refs: Reference[], shown: Reference[]) {
  if (!shown.length) return refs;
  const [known, found] = await Promise.all([shown, refs].map((list) => Promise.all(list.map(fingerprintOf))));
  return refs.filter((_, index) => {
    if (known.some((fingerprint) => isTwin(fingerprint, found[index]))) return false;
    known.push(found[index]);
    return true;
  });
}

const isTwin = (a: Fingerprint, b: Fingerprint) =>
  !!a && !!b && a.colors.reduce((sum, color, i) => sum + (color - b.colors[i]) ** 2, 0) < (TOLERANCE * a.contrast) ** 2;

function fingerprintOf(ref: Reference) {
  const known = fingerprints.get(ref);
  if (known) return known;
  const late = new Promise<null>((resolve) => setTimeout(resolve, PATIENCE_MS, null));
  const fingerprint = Promise.race([readFingerprint(ref.thumbUrl), late]);
  fingerprints.set(ref, fingerprint);
  return fingerprint;
}

async function readFingerprint(url: string): Promise<Fingerprint> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.referrerPolicy = "no-referrer";
  image.src = url;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  try {
    await image.decode();
    context!.drawImage(image, 0, 0, SIDE, SIDE);
    const colors = [...context!.getImageData(0, 0, SIDE, SIDE).data].filter((_, i) => i % 4 < 3);
    const mean = colors.reduce((sum, color) => sum + color, 0) / colors.length;
    return { colors, contrast: Math.hypot(...colors.map((color) => color - mean)) };
  } catch {
    return null;
  }
}
