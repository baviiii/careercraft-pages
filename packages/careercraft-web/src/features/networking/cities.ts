/**
 * Where Networking looks: an Australian city, or online. The list matches the
 * coach's (interview-coach-mcp domain/networking.ts AU_CITIES), which reads
 * places from search results with it.
 */
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const ONLINE = "Online";

export const CITIES = [
  "Sydney",
  "Melbourne",
  "Brisbane",
  "Perth",
  "Adelaide",
  "Canberra",
  "Hobart",
  "Darwin",
  "Gold Coast",
  "Sunshine Coast",
  "Newcastle",
  "Central Coast",
  "Wollongong",
  "Geelong",
  "Ballarat",
  "Bendigo",
  "Townsville",
  "Cairns",
  "Toowoomba",
  "Mackay",
  "Rockhampton",
  "Bundaberg",
  "Launceston",
  "Albury",
  "Wagga Wagga",
  "Dubbo",
  "Tamworth",
  "Port Macquarie",
  "Coffs Harbour",
  "Shepparton",
  "Mildura",
  "Warrnambool",
  "Horsham",
  "Mount Gambier",
  "Bunbury",
  "Mandurah",
  "Geraldton",
  "Kalgoorlie",
  "Alice Springs",
] as const;

/** The first listed city a profile location names ("Sydney NSW", "Melbourne, VIC 3000"), or null ("Remote"). */
export function cityOf(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return CITIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(raw)) ?? null;
}

/**
 * The cities in the learner's profile, first choice first: their preferred
 * locations, then where their résumé says they live. Not cached between
 * visits, so the next person signed in on this computer never sees them.
 */
export function useHomeCities() {
  return useQuery({
    queryKey: ["networking-home-cities"],
    staleTime: 0,
    gcTime: 0,
    queryFn: async (): Promise<string[]> => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return [];
      const { data } = await supabase
        .from("profiles")
        .select("preferred_locations, location_city")
        .eq("id", auth.user.id)
        .maybeSingle();
      const named = [...(data?.preferred_locations ?? []), data?.location_city].map(cityOf);
      return [...new Set(named.filter((c): c is string => Boolean(c)))];
    },
  });
}
