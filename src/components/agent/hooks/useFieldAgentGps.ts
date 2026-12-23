// src/components/agent/hooks/useFieldAgentGps.ts
//
// Extracted from FieldAgentApp.tsx (1873 lines -- flagged in the
// duplication/size audit). This file's JSX was already split into
// ./field/* and sibling components; the remaining size was ~1250 lines
// of state/effects/handlers. This hook owns real browser geolocation
// (with a deterministic regional fallback when geolocation is denied,
// e.g. inside an iframe) -- no behavior change from the original inline
// version.
import { useState } from 'react';
import React from 'react';

export interface FieldAgentGps {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
  locationName: string;
  status: 'acquiring' | 'locked' | 'fallback';
}

const AREA_FALLBACK_COORDS: Record<string, { lat: number; lng: number; name: string }> = {
  Soweto: { lat: -26.2485, lng: 27.854, name: 'Soweto Zone 4 Sector' },
  Gugulethu: { lat: -33.9782, lng: 18.5714, name: 'Gugulethu NY 115 Sector' },
  Khayelitsha: { lat: -34.0378, lng: 18.6753, name: 'Khayelitsha Lookout' },
  Tembisa: { lat: -25.9964, lng: 28.2268, name: 'Tembisa Retail Hub' },
};

export function useFieldAgentGps({
  area,
  onTriggerNotification,
}: {
  area: string;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}) {
  const [currentGps, setCurrentGps] = useState<FieldAgentGps>({
    latitude: -26.248501,
    longitude: 27.854012,
    accuracy: 3.8,
    timestamp: new Date().toISOString(),
    locationName: 'Soweto Patrol Zone 4',
    status: 'locked',
  });
  const [isAcquiringGps, setIsAcquiringGps] = useState(false);

  const refreshAgentGps = (selectedArea: string = area) => {
    setIsAcquiringGps(true);
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentGps({
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Number((pos.coords.accuracy || 3.8).toFixed(1)),
            timestamp: new Date().toISOString(),
            locationName: `${selectedArea} Patrol Sector Grid`,
            status: 'locked',
          });
          setIsAcquiringGps(false);
          if (onTriggerNotification) {
            onTriggerNotification(`GPS Location locked: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)} (±${pos.coords.accuracy?.toFixed(1) || 4}m)`, 'success');
          }
        },
        (err) => {
          console.warn('Browser geolocation restricted in iframe, initiating regional fallback coordinates', err);
          const base = AREA_FALLBACK_COORDS[selectedArea] || AREA_FALLBACK_COORDS['Soweto'];
          const jitterLat = (Math.random() - 0.5) * 0.008;
          const jitterLng = (Math.random() - 0.5) * 0.008;

          setCurrentGps({
            latitude: Number((base.lat + jitterLat).toFixed(6)),
            longitude: Number((base.lng + jitterLng).toFixed(6)),
            accuracy: 3.5,
            timestamp: new Date().toISOString(),
            locationName: base.name,
            status: 'fallback',
          });
          setIsAcquiringGps(false);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
      );
    } else {
      setIsAcquiringGps(false);
    }
  };

  React.useEffect(() => {
    refreshAgentGps(area);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area]);

  return { currentGps, isAcquiringGps, refreshAgentGps };
}
