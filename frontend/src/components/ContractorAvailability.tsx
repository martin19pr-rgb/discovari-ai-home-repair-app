import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Toggle } from "@/components/ui/toggle";
import { Clock, Plus } from "lucide-react";

interface ContractorAvailabilityProps {
  status: "available" | "offline" | "on_site";
  onStatusChange?: (newStatus: "available" | "offline") => void;
  slots?: Array<{
    id: string;
    day: string;
    startTime: string;
    endTime: string;
  }>;
  onAddSlot?: () => void;
  onRemoveSlot?: (slotId: string) => void;
}

const statusColors = {
  available: "bg-green-100 text-green-800",
  offline: "bg-red-100 text-red-800",
  on_site: "bg-blue-100 text-blue-800",
};

const daysOfWeek = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export function ContractorAvailability({
  status,
  onStatusChange,
  slots = [],
  onAddSlot,
  onRemoveSlot,
}: ContractorAvailabilityProps) {
  const [isEditing, setIsEditing] = useState(false);
  const isOnline = status !== "offline";

  const handleStatusToggle = () => {
    if (onStatusChange) {
      const newStatus = isOnline ? "offline" : "available";
      onStatusChange(newStatus);
    }
  };

  // Group slots by day
  const slotsByDay = daysOfWeek.reduce(
    (acc, day) => {
      acc[day] = slots.filter((slot) => slot.day === day);
      return acc;
    },
    {} as Record<string, typeof slots>,
  );

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Availability</CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? "Done" : "Edit"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Online Status Toggle */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Work Status</label>
            <Badge className={statusColors[status]}>
              {status.charAt(0).toUpperCase() +
                status.slice(1).replace("_", " ")}
            </Badge>
          </div>

          {isEditing && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600">
                {isOnline
                  ? "Currently available for bookings"
                  : "Not accepting new bookings"}
              </span>
              <Toggle
                pressed={isOnline}
                onPressedChange={handleStatusToggle}
                className="ml-auto"
              >
                {isOnline ? "Online" : "Offline"}
              </Toggle>
            </div>
          )}
        </div>

        {/* Working Hours */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Clock size={16} />
              Working Hours
            </h3>
            {isEditing && (
              <Button size="sm" variant="ghost" onClick={onAddSlot}>
                <Plus size={16} className="mr-1" />
                Add Slot
              </Button>
            )}
          </div>

          {slots.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">
              {isEditing
                ? "No time slots scheduled. Add one to get started!"
                : "No time slots set"}
            </p>
          ) : (
            <div className="space-y-2">
              {daysOfWeek.map((day) => {
                const daySlots = slotsByDay[day];
                if (daySlots.length === 0) return null;

                return (
                  <div key={day} className="space-y-1">
                    <p className="text-xs font-semibold text-gray-700">{day}</p>
                    {daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between bg-gray-50 p-2 rounded text-sm"
                      >
                        <span className="text-gray-900">
                          {slot.startTime} - {slot.endTime}
                        </span>
                        {isEditing && onRemoveSlot && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onRemoveSlot(slot.id)}
                            className="h-6 px-2"
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Info Text */}
        {isEditing && (
          <div className="bg-blue-50 p-3 rounded-lg text-xs text-blue-700">
            💡 Add your available working hours so homeowners can book slots
            that work for you.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
