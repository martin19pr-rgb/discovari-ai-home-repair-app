import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { apiService, Contractor } from "@/services/apiService";
import {
  CheckCircle,
  Clock,
  Loader2,
  MapPin,
  Star,
  XCircle,
} from "lucide-react";

type ContractorListProps = {
  damageReportId?: string;
  category?: string;
  userLocation?: { lat: number; lng: number } | null;
  selectedContractorId?: string | null;
  onSelect: (contractorId: string) => void;
  onContractorsChange?: (contractors: Contractor[]) => void;
};

const ContractorList = ({
  damageReportId,
  category,
  userLocation,
  selectedContractorId,
  onSelect,
  onContractorsChange,
}: ContractorListProps) => {
  const { toast } = useToast();
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const refreshTimeoutRef = useRef<number | null>(null);

  const loadContractors = useCallback(async () => {
    try {
      setLoading(true);
      const matched = await apiService.matchContractors(
        damageReportId || "",
        userLocation || undefined,
        category,
      );
      setContractors(matched);
    } catch (error: Error | unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to load contractors.";
      toast({
        title: "Error loading contractors",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [category, damageReportId, toast, userLocation]);

  useEffect(() => {
    loadContractors();
  }, [loadContractors]);

  useEffect(() => {
    onContractorsChange?.(contractors);
  }, [contractors, onContractorsChange]);

  useEffect(() => {
    const channel = supabase
      .channel("contractors-realtime-list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "contractors" },
        () => {
          if (refreshTimeoutRef.current) {
            window.clearTimeout(refreshTimeoutRef.current);
          }
          refreshTimeoutRef.current = window.setTimeout(() => {
            loadContractors();
          }, 400);
        },
      )
      .subscribe();

    return () => {
      if (refreshTimeoutRef.current) {
        window.clearTimeout(refreshTimeoutRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [loadContractors]);

  const activeContractors = useMemo(
    () => contractors.filter((contractor) => contractor.status !== "offline"),
    [contractors],
  );

  const getStatusBadge = (status: Contractor["status"]) => {
    switch (status) {
      case "available":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-300">
            <CheckCircle className="h-3 w-3 mr-1" />
            Available
          </Badge>
        );
      case "on-site":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">
            <Clock className="h-3 w-3 mr-1" />
            On Site
          </Badge>
        );
      case "offline":
      default:
        return (
          <Badge variant="outline" className="border-gray-300">
            <XCircle className="h-3 w-3 mr-1" />
            Offline
          </Badge>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (activeContractors.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground mb-4">
            0 contractors available right now.
          </p>
          <Button onClick={loadContractors} variant="outline">
            Refresh
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {activeContractors.length} contractors available
        </p>
        <Button size="sm" variant="outline" onClick={loadContractors}>
          Refresh
        </Button>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeContractors.map((contractor) => (
          <Card
            key={contractor.id}
            className={`transition-all hover:shadow-lg cursor-pointer ${
              selectedContractorId === contractor.id
                ? "ring-2 ring-primary"
                : ""
            }`}
            onClick={() => onSelect(contractor.id)}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-xl mb-1">
                    {contractor.business_name}
                  </CardTitle>
                  <CardDescription className="line-clamp-2">
                    {contractor.description || "Professional contractor"}
                  </CardDescription>
                </div>
                {getStatusBadge(contractor.status)}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="font-semibold">
                  {contractor.rating.toFixed(1)}
                </span>
                <span className="text-sm text-muted-foreground">
                  ({contractor.review_count} reviews)
                </span>
              </div>

              {contractor.specialties && contractor.specialties.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {contractor.specialties
                    .slice(0, 3)
                    .map((specialty, index) => (
                      <Badge
                        key={`${contractor.id}-${specialty}-${index}`}
                        variant="outline"
                        className="text-xs"
                      >
                        {specialty}
                      </Badge>
                    ))}
                </div>
              )}

              {(contractor.distance_km !== undefined ||
                contractor.eta_minutes !== undefined) && (
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {contractor.distance_km !== undefined && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      <span>{contractor.distance_km.toFixed(1)} km away</span>
                    </div>
                  )}
                  {contractor.eta_minutes !== undefined && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      <span>~{contractor.eta_minutes} min ETA</span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ContractorList;
