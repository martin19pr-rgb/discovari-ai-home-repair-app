import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, User, FileText } from "lucide-react";
import type { BookingRequest } from "@/hooks/useRealtimeBookings";

interface BookingRequestCardProps {
  booking: BookingRequest;
  onRespond?: (booking: BookingRequest) => void;
  onAccept?: (booking: BookingRequest) => void;
  onComplete?: (booking: BookingRequest) => void;
}

export function BookingRequestCard({
  booking,
  onRespond,
  onAccept,
  onComplete,
}: BookingRequestCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "requested":
      case "quoting":
        return "bg-yellow-100 text-yellow-800";
      case "quoted":
        return "bg-blue-100 text-blue-800";
      case "accepted":
      case "in_progress":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-ZA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const canRespond =
    booking.status === "requested" || booking.status === "quoting";
  const canAccept = booking.status === "quoted";
  const canComplete =
    booking.status === "accepted" || booking.status === "in_progress";

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="text-lg">
              {booking.homeowner?.name || "Homeowner"}
            </CardTitle>
            <div className="flex items-center gap-2 mt-1 text-sm text-gray-600">
              <User size={14} />
              <span>{booking.homeowner?.phone || "No contact"}</span>
            </div>
          </div>
          <Badge className={getStatusColor(booking.status)}>
            {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Damage Description */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <FileText size={16} />
            Damage Details
          </div>
          <p className="text-sm text-gray-600 ml-6">
            {booking.report?.description || "No description provided"}
          </p>
        </div>

        {/* Appointment Time */}
        {booking.appointment_time && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock size={16} />
            <span>{formatDate(booking.appointment_time)}</span>
          </div>
        )}

        {/* Notes */}
        {booking.homeowner_notes && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-gray-700">
              Additional Notes
            </p>
            <p className="text-sm text-gray-600">{booking.homeowner_notes}</p>
          </div>
        )}

        {/* Contractor Quote (if exists) */}
        {booking.contractor_notes && (
          <div className="space-y-1 bg-blue-50 p-3 rounded-lg">
            <p className="text-xs font-medium text-blue-700">Your Quote</p>
            <p className="text-sm text-blue-900">{booking.contractor_notes}</p>
          </div>
        )}

        {/* Insurance Badge */}
        {booking.insurance_selected && (
          <Badge variant="outline" className="bg-purple-50">
            Insurance Selected
          </Badge>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          {canRespond && onRespond && (
            <Button
              size="sm"
              onClick={() => onRespond(booking)}
              className="flex-1"
            >
              Send Quote
            </Button>
          )}
          {canAccept && onAccept && (
            <Button
              size="sm"
              onClick={() => onAccept(booking)}
              variant="outline"
              className="flex-1"
            >
              Accept Quote
            </Button>
          )}
          {canComplete && onComplete && (
            <Button
              size="sm"
              onClick={() => onComplete(booking)}
              variant="default"
              className="flex-1"
            >
              Mark Complete
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
