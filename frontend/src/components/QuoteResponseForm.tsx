import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BookingRequest } from "@/hooks/useRealtimeBookings";

interface QuoteResponseFormProps {
  booking: BookingRequest;
  contractorId: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (booking: BookingRequest, quoteReceived: boolean) => void;
}

export function QuoteResponseForm({
  booking,
  contractorId,
  isOpen,
  onClose,
  onSubmit,
}: QuoteResponseFormProps) {
  const [quoteAmount, setQuoteAmount] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!quoteAmount || !estimatedDays) {
      setError("Please fill in all required fields");
      return;
    }

    const amount = parseFloat(quoteAmount);
    const days = parseInt(estimatedDays);

    if (isNaN(amount) || amount <= 0) {
      setError("Quote amount must be a valid positive number");
      return;
    }

    if (isNaN(days) || days <= 0) {
      setError("Estimated days must be a valid positive number");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch(`/api/bookings/${booking.id}/quote`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractorId,
          quoteAmount: amount,
          estimatedDays: days,
          notes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to submit quote");
      }

      // Reset form
      setQuoteAmount("");
      setEstimatedDays("");
      setNotes("");
      onClose();
      onSubmit(booking, true);
    } catch (err) {
      console.error("Quote submission error:", err);
      setError(err instanceof Error ? err.message : "Failed to submit quote");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send Quote</DialogTitle>
          <DialogDescription>
            Quote for {booking.homeowner?.name || "homeowner"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Quote Amount */}
          <div className="space-y-2">
            <Label htmlFor="quote-amount">Quote Amount (R)</Label>
            <Input
              id="quote-amount"
              type="number"
              placeholder="0.00"
              step="0.01"
              min="0"
              value={quoteAmount}
              onChange={(e) => setQuoteAmount(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Estimated Days */}
          <div className="space-y-2">
            <Label htmlFor="estimated-days">Estimated Days to Complete</Label>
            <Input
              id="estimated-days"
              type="number"
              placeholder="1"
              min="1"
              value={estimatedDays}
              onChange={(e) => setEstimatedDays(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Additional Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any additional details about the quote or timeline..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              className="h-24"
            />
          </div>

          {/* Error Message */}
          {error && <div className="text-sm text-red-600">{error}</div>}

          {/* Summary */}
          <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1">
            <p className="font-medium text-gray-900">Quote Summary</p>
            <p className="text-gray-600">
              Amount:{" "}
              <span className="font-semibold">R{quoteAmount || "0.00"}</span>
            </p>
            <p className="text-gray-600">
              Timeline:{" "}
              <span className="font-semibold">{estimatedDays || "0"} days</span>
            </p>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Send Quote"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
