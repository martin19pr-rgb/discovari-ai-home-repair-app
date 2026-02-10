import { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { supabase } from '@/lib/supabase';
import { Contractor } from '@/services/apiService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

declare const google: any;

export type MapLocation = {
  lat: number;
  lng: number;
};

type DistanceInfo = {
  distance: string;
  duration: string;
};

type GoogleMapTrackerProps = {
  homeownerLocation: MapLocation | null;
  contractors: Contractor[];
};

const statusIcons: Record<string, string> = {
  available: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
  'on-site': 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
  offline: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
};

const getContractorLocation = (contractor: Contractor): MapLocation | null => {
  const location = contractor.current_location as MapLocation | undefined;
  if (location?.lat && location?.lng) {
    return { lat: location.lat, lng: location.lng };
  }

  const latitude = (contractor as Contractor & { latitude?: number }).latitude;
  const longitude = (contractor as Contractor & { longitude?: number }).longitude;

  if (typeof latitude === 'number' && typeof longitude === 'number') {
    return { lat: latitude, lng: longitude };
  }

  return null;
};

const GoogleMapTracker = ({ homeownerLocation, contractors }: GoogleMapTrackerProps) => {
  const [liveContractors, setLiveContractors] = useState<Contractor[]>(contractors);
  const [distanceInfo, setDistanceInfo] = useState<Record<string, DistanceInfo>>({});
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<any>(null);
  const googleRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const homeownerMarkerRef = useRef<any>(null);

  useEffect(() => {
    setLiveContractors(contractors);
  }, [contractors]);

  useEffect(() => {
    if (!homeownerLocation) return;

    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) return;

    let isActive = true;
    const loader = new Loader({ apiKey, version: 'weekly' });

    loader.load().then((google: any) => {
      if (!isActive || !mapRef.current) return;

      googleRef.current = google;
      mapInstance.current = new google.maps.Map(mapRef.current, {
        center: homeownerLocation,
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
      });

      homeownerMarkerRef.current = new google.maps.Marker({
        position: homeownerLocation,
        map: mapInstance.current,
        title: 'Your Location',
        icon: { url: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png' },
      });

      syncMarkers(google, liveContractors);
      calculateDistances(google, homeownerLocation, liveContractors);
    });

    return () => {
      isActive = false;
    };
  }, [homeownerLocation]);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey || !homeownerLocation || !googleRef.current || !mapInstance.current) return;

    if (homeownerMarkerRef.current) {
      homeownerMarkerRef.current.setPosition(homeownerLocation);
      mapInstance.current.setCenter(homeownerLocation);
    }

    syncMarkers(googleRef.current, liveContractors);
    calculateDistances(googleRef.current, homeownerLocation, liveContractors);
  }, [homeownerLocation, liveContractors]);

  useEffect(() => {
    const channel = supabase
      .channel('contractors-realtime-map')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'contractors' },
        (payload) => {
          setLiveContractors((prev) => {
            const updated = payload.new as Contractor | null;
            const removed = payload.old as Contractor | null;
            const targetId = updated?.id ?? removed?.id;

            if (!targetId) return prev;

            if (payload.eventType === 'DELETE') {
              return prev.filter((contractor) => contractor.id !== targetId);
            }

            const nextList = prev.filter((contractor) => contractor.id !== targetId);
            return updated ? [updated, ...nextList] : nextList;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const syncMarkers = (google: any, contractorList: Contractor[]) => {
    if (!mapInstance.current) return;

    const activeIds = new Set(contractorList.map((contractor) => contractor.id));
    Object.keys(markersRef.current).forEach((id) => {
      if (!activeIds.has(id)) {
        markersRef.current[id].setMap(null);
        delete markersRef.current[id];
      }
    });

    contractorList.forEach((contractor) => {
      const location = getContractorLocation(contractor);
      if (!location) return;

      const marker = markersRef.current[contractor.id];
      const iconUrl = statusIcons[contractor.status] || statusIcons.offline;

      if (!marker) {
        const newMarker = new google.maps.Marker({
          position: location,
          map: mapInstance.current,
          title: contractor.business_name || 'Contractor',
          icon: { url: iconUrl },
        });

        const info = new google.maps.InfoWindow({
          content: `<div><strong>${contractor.business_name}</strong><br/>Status: ${contractor.status}</div>`,
        });

        newMarker.addListener('click', () => info.open(mapInstance.current, newMarker));
        markersRef.current[contractor.id] = newMarker;
        return;
      }

      marker.setPosition(location);
      marker.setIcon(iconUrl);
    });
  };

  const calculateDistances = (
    google: any,
    origin: MapLocation,
    contractorList: Contractor[]
  ) => {
    if (!mapInstance.current) return;

    const contractorsWithLocation = contractorList
      .map((contractor) => ({
        contractor,
        location: getContractorLocation(contractor),
      }))
      .filter((item): item is { contractor: Contractor; location: MapLocation } => !!item.location);

    if (contractorsWithLocation.length === 0) {
      setDistanceInfo({});
      return;
    }

    const service = new google.maps.DistanceMatrixService();
    const destinations = contractorsWithLocation.map((item) => item.location);

    service.getDistanceMatrix(
      {
        origins: [origin],
        destinations,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (response, status) => {
        if (status !== 'OK' || !response?.rows?.[0]) {
          return;
        }

        const next: Record<string, DistanceInfo> = {};
        response.rows[0].elements.forEach((element, index) => {
          if (element.status !== 'OK') return;
          const contractorId = contractorsWithLocation[index]?.contractor.id;
          if (!contractorId) return;

          next[contractorId] = {
            distance: element.distance.text,
            duration: element.duration.text,
          };
        });

        setDistanceInfo(next);
      }
    );
  };

  if (!import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Live Contractor Map</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Add VITE_GOOGLE_MAPS_API_KEY to enable realtime distance tracking.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!homeownerLocation) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Live Contractor Map</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Enable location access to see contractors and live distances.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live Contractor Map</CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={mapRef} className="h-96 w-full rounded-lg border" />
        {Object.keys(distanceInfo).length > 0 && (
          <div className="mt-4 space-y-2">
            <h4 className="text-sm font-semibold text-foreground">Contractor distances</h4>
            <div className="space-y-1 text-sm text-muted-foreground">
              {liveContractors.map((contractor) => {
                const info = distanceInfo[contractor.id];
                if (!info) return null;

                return (
                  <div key={contractor.id} className="flex items-center justify-between">
                    <span>{contractor.business_name}</span>
                    <span>
                      {info.distance} • {info.duration}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GoogleMapTracker;
