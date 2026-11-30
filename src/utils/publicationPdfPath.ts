import { volumeYear } from "./volumeYear";

export function publicationPdfPath(volume: string, issue: string, doi: string, title: string): string {
  const slug = title.replace(/[^a-zA-Z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "article";
  return `${volumeYear(volume)}/vol${volume}-iss${issue}-${doi.replace(/[^a-zA-Z0-9-]/g, "-")}-${slug}.pdf`;
}