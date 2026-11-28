import { mysteryArtwork } from "virtual:mystery-artwork";

export type MysteryArtwork = { src: string; width: number; height: number };

const mysteryFiles: Record<string, readonly string[]> = {
  gaudiosa: [
    "Annuntiatio_1758062913765.webp",
    "Visitatio_1758067461554.webp",
    "Nativitas_1758067461553.webp",
    "Praesentatio_1758067461554.webp",
    "Inventio in Templo_1758067461553.webp",
  ],
  dolorosa: [
    "Agonia in Horto_1758067461551.webp",
    "Flagellatio_1758067461553.webp",
    "Coronatio Spinis_1758067461552.webp",
    "Bajulatio Crucis_1758067461552.webp",
    "Crucifixio_1758067461553.webp",
  ],
  gloriosa: [
    "Resurrectio_1758067461554.webp",
    "Ascensio_1758067461552.webp",
    "Descensus Spiritus Sancti_1758067461553.webp",
    "Assumptio_1758067461552.webp",
    "Coronatio_1758067461552.webp",
  ],
};
export function getMysteryArtwork(section: string, index: number): MysteryArtwork | undefined {
  const file = mysteryFiles[section]?.[index];
  return file ? mysteryArtwork[file] : undefined;
}
