/**
 * Hook for real-time contractor location tracking
 * Updates contractor status and location automatically
 */

import { useEffect, useState } from 'react';
import { watchPosition, Location } from '@/services/mapsService';
import { apiService } from '@/services/apiService';
import { supabase } from '@/lib/supabase';

export function useContractorTracking(contractorId: string | null) {
  const [location, setLocation] = useState<Location | null>(null);
  const [status, setStatus] = useState<'offline' | 'available' | 'on-site'>('offline');
  const [isTracking, setIsTracking] = useState(false);

  useEffect(() => {
    if (!contractorId) return;

    let watchId: number | null = null;
    let updateInterval: NodeJS.Timeout | null = null;

    const startTracking = () => {
      setIsTracking(true);

      // Watch position and update every 30 seconds
      watchId = watchPosition(
        async (newLocation) => {
          setLocation(newLocation);

          // Update contractor location in database
          try {
            await apiService.updateContractorStatus(contractorId, status, newLocation);
          } catch (error) {
            console.error('Error updating contractor location:', error);
          }
        },
        (error) => {
          console.error('Location tracking error:', error);
          setIsTracking(false);
        }
      );

      // Update status timestamp every 30 seconds
      updateInterval = setInterval(async () => {
        try {
          await supabase
            .from('contractors')
            .update({ 
              last_status_update: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', contractorId);
        } catch (error) {
          console.error('Error updating status timestamp:', error);
        }
      }, 30000);
    };

    startTracking();

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
      if (updateInterval) {
        clearInterval(updateInterval);
      }
      setIsTracking(false);
    };
  }, [contractorId, status]);

  const updateStatus = async (newStatus: 'offline' | 'available' | 'on-site') => {
    try {
      setStatus(newStatus);
      await apiService.updateContractorStatus(
        contractorId!,
        newStatus,
        location || undefined
      );
    } catch (error) {
      console.error('Error updating contractor status:', error);
    }
  };

  return {
    location,
    status,
    isTracking,
    updateStatus,
  };
}
