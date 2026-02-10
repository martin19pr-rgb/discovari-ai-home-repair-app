import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/lib/supabase";
import { apiService, AppointmentSlot } from "@/services/apiService";

const formatSlot = (slot: AppointmentSlot) => {
  const start = new Date(slot.start_time);
  const end = slot.end_time ? new Date(slot.end_time) : null;
  const startText = start.toLocaleString("en-ZA", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (!end) {
    return startText;
  }

  const endText = end.toLocaleTimeString("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return `${startText} - ${endText}`;
};

type AppointmentSlotPickerProps = {
  contractorId: string;
  selectedSlot?: AppointmentSlot | null;
  onSelect: (slot: AppointmentSlot) => void;
};

const AppointmentSlotPicker = ({
  contractorId,
  selectedSlot,
  onSelect,
}: AppointmentSlotPickerProps) => {
  const { toast } = useToast();
  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSlots = async () => {
      try {
        setIsLoading(true);
        const contractor = await apiService.getContractorById(contractorId);
        setSlots(contractor?.appointment_slots || []);
      } catch (error: Error | unknown) {
        const message =
          error instanceof Error ? error.message : "Please try again shortly.";
        toast({
          title: "Unable to load appointment slots",
          description: message,
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (contractorId) {
      loadSlots();
    }
  }, [contractorId, toast]);

  useEffect(() => {
    const channel = supabase
      .channel(`contractor-slots:${contractorId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "contractors",
          filter: `id=eq.${contractorId}`,
        },
        (payload) => {
          const updated = payload.new as {
            appointment_slots?: AppointmentSlot[];
          };
          if (updated?.appointment_slots) {
            setSlots(updated.appointment_slots);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [contractorId]);

  const availableSlots = slots.filter((slot) => slot.status !== "booked");

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-muted-foreground">
          Loading appointment slots...
        </CardContent>
      </Card>
    );
  }

  if (availableSlots.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Future Appointment Slots</CardTitle>
          <CardDescription>No upcoming slots published yet.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          You can still pick a custom date and time below.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Future Appointment Slots</CardTitle>
        <CardDescription>
          Select a contractor-approved timeslot.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {availableSlots.map((slot) => {
          const isSelected = selectedSlot?.start_time === slot.start_time;
          return (
            <Button
              key={slot.start_time}
              variant={isSelected ? "default" : "outline"}
              className="w-full justify-between"
              onClick={() => onSelect(slot)}
            >
              <span>{formatSlot(slot)}</span>
              <Badge variant={isSelected ? "default" : "outline"}>
                {slot.status === "held" ? "Held" : "Available"}
              </Badge>
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default AppointmentSlotPicker;
