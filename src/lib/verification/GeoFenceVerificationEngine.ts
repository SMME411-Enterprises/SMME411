// src/lib/verification/GeoFenceVerificationEngine.ts
/**
 * SMME411 Field Verification Geo-Fencing & Proof-of-Presence Engine
 *
 * SIMULATION ONLY. This is not wired to any real GPS capture, EXIF photo
 * inspection, or DHA (Department of Home Affairs) biometric API -- no such
 * integration exists anywhere in this codebase. mockSessions below are
 * fabricated example sessions for exercising the admin UI, and
 * createVerificationAudit() only appends to that in-memory array; it does
 * not read a real device location, inspect a real photo, call any real
 * biometric service, or write anything to the businesses/trust-score
 * tables. Treat every FieldVerificationSession this engine produces as
 * demo data until a real GPS/EXIF/DHA integration replaces it. The
 * Haversine distance math (calculateDistanceMeters/evaluateProofOfPresence)
 * is real and can be reused once real coordinates are available.
 */

export interface TownshipWardBoundary {
  wardCode: string;
  name: string;
  province: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
}

export interface FieldVerificationSession {
  id: string;
  agentId: string;
  agentName: string;
  targetBusinessId: string;
  targetBusinessName: string;
  ward: string;
  gpsCoordinates: {
    latitude: number;
    longitude: number;
    accuracyMeters: number;
  };
  geoFenceStatus: 'INSIDE_PREMISES' | 'NEARBY' | 'OUTSIDE_WARD' | 'SPOOF_DETECTED';
  distanceToPremisesMeters: number;
  exifMetadataProof: {
    photoTimestamp: string;
    cameraModel: string;
    hasGpsHeader: boolean;
    tamperDetected: boolean;
  };
  dhaBiometricMatch: boolean;
  status: 'verified_on_site' | 'flagged_review' | 'rejected' | 'pending';
  attestationHash: string;
  timestamp: string;
}

export class GeoFenceVerificationEngine {
  // Pre-mapped township economic wards
  public static readonly TOWNSHIP_WARDS: TownshipWardBoundary[] = [
    { wardCode: 'GP-SOWETO-01', name: 'Soweto (Vilakazi / Orlando West)', province: 'Gauteng', centerLat: -26.2361, centerLng: 27.9083, radiusKm: 8.5 },
    { wardCode: 'GP-ALEX-02', name: 'Alexandra Township', province: 'Gauteng', centerLat: -26.1042, centerLng: 28.0967, radiusKm: 4.2 },
    { wardCode: 'GP-TEMBISA-03', name: 'Tembisa Commercial Corridor', province: 'Gauteng', centerLat: -25.9964, centerLng: 28.2268, radiusKm: 6.0 },
    { wardCode: 'WC-KHAYELITSHA-01', name: 'Khayelitsha Enterprise Zone', province: 'Western Cape', centerLat: -34.0370, centerLng: 18.6738, radiusKm: 7.5 },
    { wardCode: 'KZN-UMLAZI-01', name: 'Umlazi Industrial Hub', province: 'KwaZulu-Natal', centerLat: -29.9678, centerLng: 30.8841, radiusKm: 9.0 },
    { wardCode: 'GP-MAMELODI-04', name: 'Mamelodi Tech & Trade Hub', province: 'Gauteng', centerLat: -25.7144, centerLng: 28.3756, radiusKm: 5.5 }
  ];

  private static mockSessions: FieldVerificationSession[] = [
    {
      id: 'FLD-VER-2026-881',
      agentId: 'AGT-KGOMOTSO-07',
      agentName: 'Kgomotso Dlamini (Senior Compliance Inspector)',
      targetBusinessId: 'biz-soweto-001',
      targetBusinessName: 'Dube Spaza & Wholesale Emporium',
      ward: 'GP-SOWETO-01 (Vilakazi / Orlando West)',
      gpsCoordinates: {
        latitude: -26.2359,
        longitude: 27.9080,
        accuracyMeters: 4.2
      },
      geoFenceStatus: 'INSIDE_PREMISES',
      distanceToPremisesMeters: 12,
      exifMetadataProof: {
        photoTimestamp: '2026-08-31T13:45:00Z',
        cameraModel: 'Samsung Galaxy Rugged Field Tab v4',
        hasGpsHeader: true,
        tamperDetected: false
      },
      dhaBiometricMatch: true,
      status: 'verified_on_site',
      attestationHash: '0x8F92B3C1049A440D9E441BCC9941A0',
      timestamp: '2026-08-31T13:45:30Z'
    },
    {
      id: 'FLD-VER-2026-882',
      agentId: 'AGT-SIPHO-12',
      agentName: 'Sipho Zulu (Ward 14 Field Officer)',
      targetBusinessId: 'biz-alex-004',
      targetBusinessName: 'Alex Auto Electrical & Spares',
      ward: 'GP-ALEX-02 (Alexandra Township)',
      gpsCoordinates: {
        latitude: -26.1044,
        longitude: 28.0965,
        accuracyMeters: 6.8
      },
      geoFenceStatus: 'INSIDE_PREMISES',
      distanceToPremisesMeters: 28,
      exifMetadataProof: {
        photoTimestamp: '2026-08-31T11:20:00Z',
        cameraModel: 'Honeywell Enterprise Barcode Terminal',
        hasGpsHeader: true,
        tamperDetected: false
      },
      dhaBiometricMatch: true,
      status: 'verified_on_site',
      attestationHash: '0x3E71A12B980041CDAE77401124EE01',
      timestamp: '2026-08-31T11:20:45Z'
    },
    {
      id: 'FLD-VER-2026-883',
      agentId: 'AGT-NTOMBI-03',
      agentName: 'Ntombi Khumalo (Cape Flats Verification Lead)',
      targetBusinessId: 'biz-khaye-019',
      targetBusinessName: 'Khayelitsha Butchery & Shisanyama',
      ward: 'WC-KHAYELITSHA-01 (Khayelitsha Enterprise Zone)',
      gpsCoordinates: {
        latitude: -34.0385,
        longitude: 18.6750,
        accuracyMeters: 8.5
      },
      geoFenceStatus: 'NEARBY',
      distanceToPremisesMeters: 95,
      exifMetadataProof: {
        photoTimestamp: '2026-08-30T16:10:00Z',
        cameraModel: 'Zebra TC26 Touch Computer',
        hasGpsHeader: true,
        tamperDetected: false
      },
      dhaBiometricMatch: true,
      status: 'verified_on_site',
      attestationHash: '0x11AB903C4459EEF0192A4B889021DD',
      timestamp: '2026-08-30T16:12:00Z'
    }
  ];

  public static getSessions(): FieldVerificationSession[] {
    return [...this.mockSessions];
  }

  /**
   * Calculates Haversine distance in meters between two lat/lng pairs
   */
  public static calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth radius in meters
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.round(R * c);
  }

  /**
   * Verifies an active GPS ping against registered business coordinates
   */
  public static evaluateProofOfPresence(
    targetLat: number,
    targetLng: number,
    agentLat: number,
    agentLng: number,
    accuracyMeters: number
  ): {
    status: FieldVerificationSession['geoFenceStatus'];
    distanceMeters: number;
    isValidPresence: boolean;
  } {
    const distanceMeters = this.calculateDistanceMeters(targetLat, targetLng, agentLat, agentLng);

    if (accuracyMeters > 50) {
      return { status: 'SPOOF_DETECTED', distanceMeters, isValidPresence: false };
    }

    if (distanceMeters <= 50) {
      return { status: 'INSIDE_PREMISES', distanceMeters, isValidPresence: true };
    } else if (distanceMeters <= 200) {
      return { status: 'NEARBY', distanceMeters, isValidPresence: true };
    } else {
      return { status: 'OUTSIDE_WARD', distanceMeters, isValidPresence: false };
    }
  }

  public static createVerificationAudit(sessionData: Partial<FieldVerificationSession>): FieldVerificationSession {
    const session: FieldVerificationSession = {
      id: `FLD-VER-${Date.now().toString(36).toUpperCase()}`,
      agentId: sessionData.agentId || 'AGT-FIELD-01',
      agentName: sessionData.agentName || 'On-Duty Compliance Field Agent',
      targetBusinessId: sessionData.targetBusinessId || 'biz-soweto-001',
      targetBusinessName: sessionData.targetBusinessName || 'Soweto Enterprise',
      ward: sessionData.ward || 'GP-SOWETO-01',
      gpsCoordinates: sessionData.gpsCoordinates || {
        latitude: -26.2361,
        longitude: 27.9083,
        accuracyMeters: 4.0
      },
      geoFenceStatus: sessionData.geoFenceStatus || 'INSIDE_PREMISES',
      distanceToPremisesMeters: sessionData.distanceToPremisesMeters || 15,
      exifMetadataProof: sessionData.exifMetadataProof || {
        photoTimestamp: new Date().toISOString(),
        cameraModel: 'SMME411 Rugged Field Auditor App',
        hasGpsHeader: true,
        tamperDetected: false
      },
      dhaBiometricMatch: sessionData.dhaBiometricMatch ?? true,
      status: 'verified_on_site',
      attestationHash: `0x${Math.random().toString(16).substring(2, 10).toUpperCase()}${Date.now().toString(16).toUpperCase()}`,
      timestamp: new Date().toISOString()
    };

    this.mockSessions.unshift(session);
    return session;
  }
}
