/**
 * The Resources kit's link pieces: a site's icon and a title that links out.
 * Styled by kit.css, so they render inside .cc-kit.
 */
import { ArrowUpRight, Library } from "lucide-react";

import { initials, useSiteLogo } from "@/lib/brandLogos";

/** The site's own icon, its initials when there isn't one, or the library's mark. */
export function SiteIcon({ site, fallback, library = false }: { site: string; fallback?: string; library?: boolean }) {
  const logo = useSiteLogo(library ? null : site);
  if (library) {
    return (
      <span className="kt-icon kt-icon--library" aria-hidden>
        <Library className="h-4 w-4" />
      </span>
    );
  }
  if (!logo) {
    return (
      <span className="kt-icon kt-icon--initials" aria-hidden>
        {initials(site || fallback || "")}
      </span>
    );
  }
  return (
    <span className="kt-icon" aria-hidden>
      <img src={logo.src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={logo.onError} />
    </span>
  );
}

/** A title that links out, its arrow kept on the line with the last word. */
export function TitleLink({ title, url }: { title: string; url: string }) {
  const words = title.split(" ");
  const last = words.pop() ?? "";
  return (
    <a className="kt-card__title" href={url} target="_blank" rel="noreferrer">
      {words.length ? `${words.join(" ")} ` : ""}
      <span className="whitespace-nowrap">
        {last}
        <ArrowUpRight className="kt-card__arrow" aria-hidden />
      </span>
    </a>
  );
}
