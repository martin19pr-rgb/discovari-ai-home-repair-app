import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Clock,
  Star,
  CheckCircle,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

interface ContractorCardProps {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  completedJobs: number;
  totalJobs: number;
  distance: number;
  distanceText: string;
  eta: number;
  etaText: string;
  status: "available" | "offline" | "on_site";
  hasSlots: boolean;
  onRequestQuote: (contractorId: string) => void;
  onBookSlot?: (contractorId: string) => void;
  loading?: boolean;
}

export function ContractorCard({
  id,
  name,
  specialty,
  rating,
  completedJobs,
  totalJobs,
  distance,
  distanceText,
  eta,
  etaText,
  status,
  hasSlots,
  onRequestQuote,
  onBookSlot,
  loading = false,
}: ContractorCardProps) {
  const completionRate =
    totalJobs > 0
      ? Math.round((completedJobs / totalJobs) * 100)
      : 0;

  const statusColor = {
    available: "bg-green-50 border-green-200 text-green-900",
    offline: "bg-gray-50 border-gray-200 text-gray-900",
    on_site: "bg-blue-50 border-blue-200 text-blue-900",
  };

  const statusIcon = {
    available: <CheckCircle className="h-4 w-4 text-green-600" />,
    offline: <AlertCircle className="h-4 w-4 text-gray-600" />,
    on_site: <Clock className="h-4 w-4 text-blue-600" />,
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="text-lg">{name}</CardTitle>
            <CardDescription>{specialty}</CardDescription>
          </div>
          <Badge
            variant="outline"
            className={`capitalize ${statusColor[status]}`}
          >
            {statusIcon[status]}
            <span className="ml-1">{status}</span>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Rating and Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < Math.round(rating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-300"
                  }`}
                />
              ))}
            </div>
            <span className="font-semibold">{rating.toFixed(1)}</span>
          </div>
          <div className="text-sm text-muted-foreground">
            {completedJobs} of {totalJobs} jobs
          </div>
        </div>

        {/* Location and ETA */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="h-4 w-4 flex-shrink-0" />
            <span>{distanceText}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="h-4 w-4 flex-shrink-0" />
            <span>{etaText}</span>
          </div>
        </div>

        {/* Completion Rate */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>Completion Rate</span>
            <span>{completionRate}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRequestQuote(id)}
            disabled={loading || status === "offline"}
            className="flex-1"
          >
            <MessageSquare className="h-4 w-4 mr-1" />
            Request Quote
          </Button>
          {hasSlots && onBookSlot && (
            <Button
              size="sm"
              onClick={() => onBookSlot(id)}
              disabled={loading || status === "offline"}
              className="flex-1"
            >
              Book Slot
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
