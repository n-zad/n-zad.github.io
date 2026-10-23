import { content } from "./content";

export type { LabeledLink } from "./content";

export const { profile, hero, about, internships, games, playlists, everythingPlaylist } = content;

export function linkAttrs(href: string): { target?: "_blank"; rel?: string } {
  const opensInNewTab = href.startsWith("https://") || href.startsWith("http://") || href.endsWith(".pdf");
  if (opensInNewTab) {
    return { target: "_blank", rel: "noreferrer" };
  }
  return {};
}
