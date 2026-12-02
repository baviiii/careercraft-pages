/** Networking's "Near" row: the learner's own cities as chips, Online, and a box to type any other city. */
import { useId, useState } from "react";
import { Globe2, MapPin, Search } from "lucide-react";

import { CITIES, ONLINE } from "./cities";
import "@/components/career-dev/study.css";
import "./networking.css";

export default function CityPicker({ city, choices, onPick }: { city: string | null; choices: string[]; onPick: (city: string) => void }) {
  const others = CITIES.filter((c) => !choices.includes(c));
  const [typed, setTyped] = useState("");
  const listId = useId();

  /** Typing picks a city once its whole name is in and no longer name starts the same way; with `loose` (Enter) the
   *  text needn't be whole ("dub" → Dubbo). Text that names no city does nothing. */
  const pick = (text: string, loose: boolean) => {
    const t = text.trim().toLowerCase();
    if (!t) return;
    const starts = CITIES.filter((c) => c.toLowerCase().startsWith(t));
    const exact = starts.find((c) => c.toLowerCase() === t);
    const hit = loose ? (exact ?? starts[0]) : exact && starts.length === 1 ? exact : undefined;
    if (hit) {
      onPick(hit);
      setTyped("");
    }
  };

  return (
    <div className="cc-study cc-net nt-picker" role="group" aria-label="Where to look">
      <span className="nt-picker__label">
        <MapPin className="h-3.5 w-3.5" aria-hidden /> Near
      </span>
      {[...choices, ONLINE].map((c) => (
        <button key={c} type="button" className="nt-chip" aria-pressed={c === city} onClick={() => onPick(c)}>
          {c === ONLINE && <Globe2 className="h-3.5 w-3.5" aria-hidden />}
          {c}
        </button>
      ))}
      <span className="nt-find">
        <Search aria-hidden />
        <input
          className="nt-chip nt-chip--input"
          list={listId}
          value={typed}
          placeholder={choices.length ? "Another city…" : "Type a city…"}
          aria-label="Another city"
          autoComplete="off"
          onChange={(e) => {
            setTyped(e.target.value);
            pick(e.target.value, false);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            pick(typed, true);
          }}
        />
        <datalist id={listId}>
          {others.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </span>
    </div>
  );
}
