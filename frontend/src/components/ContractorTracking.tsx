/**
 * Real-time Contractor Tracking Component
 * Shows contractor location and status on a map
 */

import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, Navigation } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { getDistanceAndETA, Location } from '@/services/mapsService';
import { supabase } from '@/lib/supabase';

interface ContractorTrackingProps {
  contractorId: string;
  userLocation?: Location;
  bookingId?: string;
}

export default function ContractorTracking({
  contractorId,
  userLocation,
  bookingId,
}: ContractorTrackingProps) {
  const [contractorLocation, setContractorLocation] = useState<Location | null>(null);
  const [status, setStatus] = useState<'offline' | 'available' | 'on-site'>('offline');
  const [distance, setDistance] = useState<number | null>(null);
  const [eta, setEta] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const subscriptionRef = useRef<any>(null);

  useEffect(() => {
    // Subscribe to contractor status/location changes
    const channel = supabase
      .channel(`contractor-tracking:${contractorId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'contractors',
          filter: `id=eq.${contractorId}`,
        },
        (payload) => {
          const contractor = payload.new as any;
          if (contractor.current_location) {
            setContractorLocation({
              lat: contractor.current_location.lat,
              lng: contractor.current_location.lng,
            });
          }
          if (contractor.status) {
            setStatus(contractor.status);
          }
          updateDistanceAndETA(contractor.current_location);
        }
      )
      .subscribe();

    subscriptionRef.current = channel;

    // Initial load
    loadContractorData();

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }
    };
  }, [contractorId]);

  const loadContractorData = async () => {
    try {
      setIsLoading(true);
      const contractor = await apiService.getContractorById(contractorId);
      
      if (contractor?.current_location) {
        setContractorLocation({
          lat: contractor.current_location.lat,
          lng: contractor.current_location.lng,
        });
        updateDistanceAndETA(contractor.current_location);
      }
      
      if (contractor?.status) {
        setStatus(contractor.status);
      }
    } catch (error) {
      console.error('Error loading contractor data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateDistanceAndETA = async (location: Location | null) => {
    if (!location || !userLocation) return;

    try {
      const result = await getDistanceAndETA(userLocation, location);
      setDistance(result.distance);
      setEta(result.duration);
    } catch (error) {
      console.error('Error calculating distance:', error);
    }
  };

  const statusColors = {
    offline: 'bg-gray-100 text-gray-800 border-gray-300',
    available: 'bg-green-100 text-green-800 border-green-300',
    'on-site': 'bg-yellow-100 text-yellow-800 border-yellow-300',
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">Loading tracking data...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Navigation className="h-5 w-5" />
          Real-Time Tracking
        </CardTitle>
        <CardDescription>Live contractor location and status</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Status</span>
          <Badge className={statusColors[status]}>
            {status === 'on-site' ? 'On Site' : status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        </div>

        {contractorLocation && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Location</span>
              <div className="flex items-center gap-1 text-sm">
                <MapPin className="h-4 w-4" />
                <span>{contractorLocation.lat.toFixed(4)}, {contractorLocation.lng.toFixed(4)}</span>
              </div>
            </div>

            {distance !== null && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Distance</span>
                <span className="text-sm font-medium">{distance.toFixed(1)} km</span>
              </div>
            )}

            {eta !== null && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">ETA</span>
                <div className="flex items-center gap-1 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  <span>~{eta} minutes</span>
                </div>
              </div>
            )}

            {/* Google Maps Embed (if API key available) */}
            {import.meta.env.VITE_GOOGLE_MAPS_API_KEY && (
              <div className="mt-4 rounded-lg overflow-hidden border">
                <iframe
                  width="100%"
                  height="200"
                  style={{ border: 0 }}
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://www.google.com/maps/embed/v1/place?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&q=${contractorLocation.lat},${contractorLocation.lng}&zoom=15`}
                />
              </div>
            )}
          </>
        )}

        {!contractorLocation && (
          <div className="text-center text-sm text-muted-foreground py-4">
            Location tracking not active
          </div>
        )}
      </CardContent>
    </Card>
  );
}
