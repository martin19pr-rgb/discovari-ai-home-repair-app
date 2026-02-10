import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar, Clock } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface SlotPickerProps {
  slots: string[];
  contractorName: string;
  onSelect: (slot: string, note: string) => void;
  onCancel: () => void;
  loading?: boolean;
}

export function SlotPicker({
  slots,
  contractorName,
  onSelect,
  onCancel,
  loading = false,
}: SlotPickerProps) {
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const handleSubmit = () => {
    if (!selectedSlot) return;
    onSelect(selectedSlot, note);
  };

  // Parse and format slot times
  const formatSlot = (slot: string) => {
    try {
      const date = new Date(slot);
      if (isNaN(date.getTime())) return slot;
      return date.toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return slot;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Available Slots
        </CardTitle>
        <CardDescription>
          Select a time slot with {contractorName}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {slots && slots.length > 0 ? (
          <>
            <div className="grid gap-2 max-h-64 overflow-y-auto">
              {slots.map((slot, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedSlot(slot)}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                    selectedSlot === slot
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    {formatSlot(slot)}
                  </span>
                  {selectedSlot === slot && (
                    <div className="ml-auto w-5 h-5 rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Add a note (optional)
              </label>
              <Textarea
                placeholder="Any special instructions or notes for the contractor..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={loading}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!selectedSlot || loading}
                className="flex-1"
              >
                {loading ? "Booking..." : "Book Slot"}
              </Button>
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-muted-foreground">
            <p>No available slots</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
