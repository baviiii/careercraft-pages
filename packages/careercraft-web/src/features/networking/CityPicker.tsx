/** Networking's "Near" row: the learner's own cities as chips, Online, and any other city. */
import { Globe2, MapPin } from "lucide-react";

import { CITIES, ONLINE } from "./cities";
import "@/components/career-dev/study.css";
import "./networking.css";

export default function CityPicker({ city, choices, onPick }: { city: string | null; choices: string[]; onPick: (city: string) => void }) {
  const others = CITIES.filter((c) => !choices.includes(c));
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
      <span className="nt-select">
        <select
          className="nt-chip nt-chip--select"
          aria-label="Another city"
          value=""
          onChange={(e) => e.target.value && onPick(e.target.value)}
        >
          <option value="">{choices.length ? "Another city…" : "Pick a city…"}</option>
          {others.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}
