// src/hooks/useRealtime.ts (updated - replace your existing file)
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient"; // Correct path to supabaseClient

// Define types for realtime payloads
interface RealtimePayload<T> {
  eventType: "INSERT" | "UPDATE" | "DELETE";
  new?: T;
  old?: T;
}

interface ContractorProfile {
  user_id: string;
  status: "available" | "on-site" | "offline" | "en-route" | "arrived";
  location?: { lat: number; lng: number };
  current_location?: { lat: number; lng: number };
  verified: boolean;
  rating?: number;
  total_jobs?: number;
  distance_km?: number;
  user?: {
    id: string;
    name?: string;
    phone?: string;
    email?: string;
  };
  [key: string]: unknown;
}

interface Booking {
  id: string;
  homeowner_id: string;
  contractor_id: string;
  status: "pending" | "accepted" | "in-progress" | "completed" | "cancelled";
  created_at?: string;
  updated_at?: string;
  quote_amount?: number;
  damage_description?: string;
  property_address?: string;
  [key: string]: unknown;
}

interface Payment {
  id: string;
  booking_id: string;
  user_id: string;
  contractor_id: string;
  amount_cents: number;
  status: string;
  created_at: string;
  [key: string]: unknown;
}

interface LocationData {
  lat: number;
  lng: number;
  timestamp: string;
}

export function useRealtimeContractors() {
  const [contractors, setContractors] = useState<ContractorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const { data, error: err } = await supabase
          .from("contractor_profiles")
          .select("*")
          .eq("verified", true);

        if (err) throw err;
        setContractors(data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load contractors",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchInitial();

    const subscription = supabase
      .channel("contractor_profiles_changes")
      .on<RealtimePayload<ContractorProfile>>(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "contractor_profiles",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newData = payload.new as unknown as ContractorProfile;
            setContractors((prev) => [...prev, newData]);
          } else if (payload.eventType === "UPDATE") {
            const newData = payload.new as unknown as ContractorProfile;
            setContractors((prev) =>
              prev.map((c) => (c.user_id === newData.user_id ? newData : c)),
            );
          } else if (payload.eventType === "DELETE") {
            const oldData = payload.old as unknown as ContractorProfile;
            setContractors((prev) =>
              prev.filter((c) => c.user_id !== oldData.user_id),
            );
          }
        },
      )
      .subscribe();

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  return { contractors, loading, error };
}

export function useRealtimeBookings(userId?: string) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    const fetchInitial = async () => {
      try {
        const { data, error: err } = await supabase
          .from("bookings")
          .select("*")
          .or(`homeowner_id.eq.${userId},contractor_id.eq.${userId}`);

        if (err) throw err;
        setBookings(data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load bookings",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchInitial();

    const subscription = supabase
      .channel(`bookings_${userId}`)
      .on<RealtimePayload<Booking>>(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
          filter: `homeowner_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newData = payload.new as unknown as Booking;
            setBookings((prev) => [...prev, newData]);
          } else if (payload.eventType === "UPDATE") {
            const newData = payload.new as unknown as Booking;
            setBookings((prev) =>
              prev.map((b) => (b.id === newData.id ? newData : b)),
            );
          } else if (payload.eventType === "DELETE") {
            const oldData = payload.old as unknown as Booking;
            setBookings((prev) => prev.filter((b) => b.id !== oldData.id));
          }
        },
      )
      .subscribe();

    return () => {
      subscription?.unsubscribe();
    };
  }, [userId]);

  return { bookings, loading, error };
}

export function useRealtimeContractorStatus(contractorId?: string) {
  const [contractor, setContractor] = useState<ContractorProfile | null>(null);
  const [loading, setLoading] = useState(!!contractorId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!contractorId) return;

    const fetchInitial = async () => {
      try {
        const { data, error: err } = await supabase
          .from("contractor_profiles")
          .select("*")
          .eq("user_id", contractorId)
          .single();

        if (err) throw err;
        setContractor(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load contractor",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchInitial();

    const subscription = supabase
      .channel(`contractor_${contractorId}`)
      .on<RealtimePayload<ContractorProfile>>(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "contractor_profiles",
          filter: `user_id=eq.${contractorId}`,
        },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const newData = payload.new as unknown as ContractorProfile;
            setContractor(newData);
          }
        },
      )
      .subscribe();

    return () => {
      subscription?.unsubscribe();
    };
  }, [contractorId]);

  return { contractor, loading, error };
}

// Payment tracking hook
export function useRealtimePayments(
  userId?: string,
  role?: "homeowner" | "contractor",
) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(!!userId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !role) return;

    const fetchInitial = async () => {
      try {
        let query = supabase
          .from("payments")
          .select("*")
          .order("created_at", { ascending: false });

        if (role === "homeowner") {
          query = query.eq("user_id", userId);
        } else {
          query = query.eq("contractor_id", userId);
        }

        const { data, error: err } = await query;

        if (err) throw err;
        setPayments(data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load payments",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchInitial();

    const subscription = supabase
      .channel(`payments_${userId}`)
      .on<RealtimePayload<Payment>>(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payments",
          filter:
            role === "homeowner"
              ? `user_id=eq.${userId}`
              : `contractor_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newData = payload.new as unknown as Payment;
            setPayments((prev) => [newData, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            const newData = payload.new as unknown as Payment;
            setPayments((prev) =>
              prev.map((p) => (p.id === newData.id ? newData : p)),
            );
          }
        },
      )
      .subscribe();

    return () => {
      subscription?.unsubscribe();
    };
  }, [userId, role]);

  return { payments, loading, error };
}

// Contractor location tracking hook
export function useContractorTracking(bookingId?: string) {
  const [contractor, setContractor] = useState<ContractorProfile | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(!!bookingId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId) return;

    const fetchInitial = async () => {
      try {
        const { data: booking, error: bookingErr } = await supabase
          .from("bookings")
          .select("contractor_id")
          .eq("id", bookingId)
          .single();

        if (bookingErr) throw bookingErr;

        const { data: contractorData, error: contractorErr } = await supabase
          .from("contractor_profiles")
          .select("*")
          .eq("user_id", booking.contractor_id)
          .single();

        if (contractorErr) throw contractorErr;

        setContractor(contractorData);
        if (contractorData?.current_location) {
          setLocation(contractorData.current_location as LocationData);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load contractor",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchInitial();

    const subscription = supabase
      .channel(`tracking_${bookingId}`)
      .on<RealtimePayload<ContractorProfile>>(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "contractor_profiles",
        },
        (payload) => {
          const profileData = payload.new as unknown as ContractorProfile;
          if (profileData && profileData.current_location) {
            setContractor(profileData);
            setLocation(profileData.current_location as LocationData);
          }
        },
      )
      .subscribe();

    return () => {
      subscription?.unsubscribe();
    };
  }, [bookingId]);

  return { contractor, location, loading, error };
}

export default supabase;
