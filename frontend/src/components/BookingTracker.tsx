import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/lib/supabase";
import { apiService, Booking } from "@/services/apiService";

const statusLabels: Record<Booking["status"], string> = {
  scheduled: "Scheduled",
  confirmed: "Confirmed",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const statusStyles: Record<Booking["status"], string> = {
  scheduled: "bg-blue-100 text-blue-800 border-blue-300",
  confirmed: "bg-indigo-100 text-indigo-800 border-indigo-300",
  in_progress: "bg-yellow-100 text-yellow-800 border-yellow-300",
  completed: "bg-green-100 text-green-800 border-green-300",
  cancelled: "bg-gray-100 text-gray-800 border-gray-300",
};

type BookingTrackerProps = {
  bookingId: string;
  onBookingUpdate?: (booking: Booking) => void;
};

const BookingTracker = ({
  bookingId,
  onBookingUpdate,
}: BookingTrackerProps) => {
  const { toast } = useToast();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const previousStatusRef = useRef<Booking["status"] | null>(null);

  useEffect(() => {
    const loadBooking = async () => {
      try {
        setIsLoading(true);
        const data = await apiService.getBookingById(bookingId);
        if (data) {
          setBooking(data);
          previousStatusRef.current = data.status;
          onBookingUpdate?.(data);
        }
      } catch (error: Error | unknown) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load booking details.";
        toast({
          title: "Booking not found",
          description: message,
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadBooking();
  }, [bookingId, onBookingUpdate, toast]);

  useEffect(() => {
    const channel = supabase
      .channel(`booking-tracker:${bookingId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
          filter: `id=eq.${bookingId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") return;
          const updated = payload.new as Booking;
          setBooking(updated);
          onBookingUpdate?.(updated);

          if (
            previousStatusRef.current &&
            previousStatusRef.current !== updated.status
          ) {
            toast({
              title: "Booking status updated",
              description: `Status changed to ${statusLabels[updated.status]}.`,
            });
          }
          previousStatusRef.current = updated.status;
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookingId, onBookingUpdate, toast]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading booking status...
        </CardContent>
      </Card>
    );
  }

  if (!booking) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Booking not available.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Booking Status</CardTitle>
        <CardDescription>Live updates for this appointment</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Status</span>
          <Badge className={statusStyles[booking.status]}>
            {statusLabels[booking.status]}
          </Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Scheduled</span>
          <span className="text-sm font-medium">
            {new Date(
              `${booking.scheduled_date}T${booking.scheduled_time}`,
            ).toLocaleString("en-ZA", {
              weekday: "short",
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
        {booking.notes && (
          <div className="text-sm text-muted-foreground">
            Notes: <span className="text-foreground">{booking.notes}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BookingTracker;
