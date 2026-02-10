import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

export interface Contractor {
  id: string;
  user_id: string;
  plumbing_role: string;
  latitude: number;
  longitude: number;
  status: "available" | "offline" | "on_site";
  appointment_slots: string[];
  rating: number;
  total_jobs: number;
  completed_jobs: number;
  user?: {
    id: string;
    name: string;
    phone: string;
    email: string;
  };
  distance?: number;
  distanceText?: string;
  durationMinutes?: number;
  durationText?: string;
  /** AI match score (0–1) when using useRealtimeContractors with damageType/assessmentId */
  match_score?: number;
  /** AI reasoning for match when available */
  match_reasoning?: string;
}

export interface UseRealtimeContractorsOptions {
  lat?: number;
  lng?: number;
  radius?: number;
  /** When set, use AI-driven matching (location + damage type + severity) */
  damageType?: string;
  severity?: string;
  assessmentId?: string;
}

export function useRealtimeContractors(
  lat?: number,
  lng?: number,
  radius: number = 50,
  options?: {
    damageType?: string;
    severity?: string;
    assessmentId?: string;
  },
) {
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<ReturnType<typeof supabase.channel> | null>(
    null,
  );

  const useAIMatch =
    options &&
    (options.damageType || options.assessmentId);

  useEffect(() => {
    const fetchContractors = async () => {
      if (!lat || !lng) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        if (useAIMatch) {
          const res = await fetch("/api/contractors/ai-match", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              latitude: lat,
              longitude: lng,
              damageType: options?.damageType,
              severity: options?.severity ?? "medium",
              assessmentId: options?.assessmentId ?? undefined,
              limit: 15,
            }),
          });
          if (!res.ok) throw new Error("Failed to fetch AI-matched contractors");
          const data = await res.json();
          const list = (data.contractors || []).map((c: any) => ({
            id: c.contractor_id,
            user_id: c.contractor_id,
            plumbing_role: "",
            latitude: 0,
            longitude: 0,
            status: "available" as const,
            appointment_slots: c.available_slots || [],
            rating: 0,
            total_jobs: 0,
            completed_jobs: 0,
            user: { id: c.contractor_id, name: c.contractor_name, phone: "", email: "" },
            match_score: c.match_score,
            match_reasoning: c.reasoning,
          }));
          setContractors(list);
        } else {
          const response = await fetch(
            `/api/contractors/nearby?lat=${lat}&lng=${lng}&radius=${radius}`,
          );
          if (!response.ok) throw new Error("Failed to fetch contractors");
          const data = await response.json();
          setContractors(data.contractors || []);
        }
      } catch (err) {
        console.error("Error fetching contractors:", err);
        setError(
          err instanceof Error ? err.message : "Failed to fetch contractors",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchContractors();

    const subscription = supabase
      .channel("contractor_updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "contractor_profiles" },
        () => fetchContractors(),
      )
      .subscribe();

    subscriptionRef.current = subscription;

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }
    };
  }, [lat, lng, radius, useAIMatch, options?.damageType, options?.severity, options?.assessmentId]);

  return { contractors, loading, error };
}
