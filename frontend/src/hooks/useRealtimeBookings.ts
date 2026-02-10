import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

export interface BookingRequest {
  id: string;
  homeowner_id: string;
  contractor_id: string;
  report_id: string;
  appointment_time: string;
  status:
    | "requested"
    | "quoting"
    | "quoted"
    | "accepted"
    | "in_progress"
    | "completed";
  insurance_selected: boolean;
  homeowner_notes: string;
  contractor_notes: string;
  created_at: string;
  updated_at: string;
  homeowner?: {
    name: string;
    phone: string;
    email?: string;
  };
  report?: {
    description: string;
    price_calc?: Record<string, unknown>;
    image_url?: string;
  };
}

export function useRealtimeBookings(contractorId?: string) {
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<ReturnType<typeof supabase.channel> | null>(
    null,
  );

  useEffect(() => {
    if (!contractorId) {
      setLoading(false);
      return;
    }

    const fetchBookings = async () => {
      try {
        setLoading(true);
        setError(null);

        // Initial fetch of booking requests for contractor
        const response = await fetch(
          `/api/bookings/user/${contractorId}?role=contractor`,
        );
        if (!response.ok) throw new Error("Failed to fetch bookings");

        const data = await response.json();
        setBookings(data.bookings || []);
      } catch (err) {
        console.error("Error fetching bookings:", err);
        setError(
          err instanceof Error ? err.message : "Failed to fetch bookings",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();

    // Subscribe to realtime changes in bookings
    const subscription = supabase
      .channel("contractor_bookings")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings" },
        (payload: Record<string, unknown>) => {
          console.log("Booking update:", payload);

          // Re-fetch bookings when any update occurs
          fetchBookings();
        },
      )
      .subscribe();

    subscriptionRef.current = subscription;

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }
    };
  }, [contractorId]);

  return { bookings, loading, error };
}
