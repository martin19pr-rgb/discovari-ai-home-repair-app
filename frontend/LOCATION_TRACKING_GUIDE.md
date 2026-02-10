# Location-Based Contractor Matching System

## Overview

The location-based contractor matching system enables homeowners and contractors to automatically find each other through GPS tracking and real-time location services. This system provides a seamless experience for homeowners to set their location, discover nearby contractors, and track them in real-time.

## Features Implemented

### 1. **Homeowner Location Management**

- **Auto-detect Location**: Users can click "Use My Location" to automatically detect their GPS coordinates
- **Custom Location Input**: Users can enter a custom address if they prefer not to share exact location
- **Address Reverse Geocoding**: Coordinates are converted to human-readable addresses
- **Location Watching**: Continuous location updates for accurate tracking

### 2. **Contractor Discovery**

- **Nearby Contractor Search**: Find contractors within 50km radius (configurable)
- **Contractor Status Indicators**:
  - 🟢 **Available**: Ready to accept new jobs
  - 🔵 **On-Site**: Currently working at another location
  - ⚫ **Offline**: Not currently accepting jobs
- **Real-time Information**:
  - Distance from homeowner
  - Estimated Time of Arrival (ETA)
  - Quote price
  - Rating and reviews
  - Verification badge for trusted contractors

### 3. **Appointment Slot Management**

- **View Available Slots**: Each contractor shows their available appointment times
- **Select Preferred Time**: Homeowners can choose their preferred appointment slot
- **Slot Confirmation**: Slots are reserved when booking is confirmed

### 4. **Real-time Contractor Tracking**

- **Live Location Updates**: Track contractor's GPS location in real-time
- **Status Updates**:
  - "En-route" - Contractor is traveling to your location
  - "Arrived" - Contractor has reached your location
  - "On-site" - Work has started
- **ETA Updates**: Real-time ETA countdown as contractor approaches
- **WebSocket Integration**: Continuous updates via WebSocket connection

### 5. **Make a Request Button**

- **One-Click Booking**: "Make a Request" button sends booking request to contractor
- **Smart Routing**: Automatically navigates to tracking page after booking
- **Confirmation Notifications**: Toast notifications confirm request status

## Technical Architecture

### API Endpoints

#### Geolocation APIs

```
GET /api/location/reverse-geocode?lat={latitude}&lng={longitude}
  - Convert GPS coordinates to address
  - Returns: { address: string }

GET /api/contractors/{contractorId}/availability?date={YYYY-MM-DD}
  - Get available appointment slots for contractor
  - Returns: { slots: string[] }

GET /api/contractors/{contractorId}/location
  - Get contractor's current location
  - Returns: ContractorTrackingUpdate

WS /api/contractors/{contractorId}/location/stream
  - WebSocket stream for real-time location updates
  - Emits: ContractorTrackingUpdate every 5 seconds
```

#### Contractor APIs

```
POST /api/contractors/nearby
  - Request: { location: string, type: string, radius: number, geoLocation: GeoLocation }
  - Response: Contractor[]

POST /api/bookings
  - Request: { contractorId, reportId, estimatedCost, location, geoLocation, appointmentSlot }
  - Response: { bookingId: string, success: boolean }
```

### TypeScript Interfaces

```typescript
interface GeoLocation {
  latitude: number;
  longitude: number;
  address?: string;
  accuracy?: number;
  timestamp: number;
}

interface Contractor {
  id: number;
  name: string;
  rating: number;
  reviews: number;
  experience: number;
  distance: number; // in km
  eta: number; // in minutes
  quote: number;
  verified: boolean;
  latitude: number;
  longitude: number;
  status: "available" | "on-site" | "offline";
  currentAddress?: string;
  appointmentSlots: string[];
  phoneNumber?: string;
}

interface ContractorTrackingUpdate {
  contractorId: number;
  latitude: number;
  longitude: number;
  eta: number;
  status: "en-route" | "arrived" | "on-site";
  timestamp: number;
}
```

## API Implementation Guide (Frontend)

### 1. Get User Location

```typescript
import homeownerApi from "@/api/homeowner";

// Auto-detect location
const location = await homeownerApi.geolocation.getCurrentLocation();
// Returns: { latitude, longitude, accuracy, timestamp }

// Get address from coordinates
const address = await homeownerApi.geolocation.getAddressFromCoordinates(
  location.latitude,
  location.longitude,
);
```

### 2. Search Nearby Contractors

```typescript
const contractors = await homeownerApi.contractors.getNearbyContractors({
  location: `${lat},${lng}`,
  type: "plumber,electrician,carpenter",
  radius: 50,
  geoLocation: {
    latitude: lat,
    longitude: lng,
    timestamp: Date.now(),
  },
});
// Returns: Contractor[]
```

### 3. Get Contractor Availability

```typescript
const slots = await homeownerApi.contractors.getAvailability(
  contractorId,
  "2026-02-15", // YYYY-MM-DD format
);
// Returns: string[] of time slots like ["09:00 AM", "10:30 AM", "2:00 PM"]
```

### 4. Make a Booking Request

```typescript
const booking = await homeownerApi.bookings.createBooking({
  contractorId: 1,
  reportId: "report-123",
  estimatedCost: 2500,
  location: "123 Main St, Cape Town",
  geoLocation: {
    latitude: -33.9249,
    longitude: 18.4241,
    timestamp: Date.now(),
  },
  appointmentSlot: "09:00 AM",
  description: "Roof leak repair needed",
});
// Returns: { bookingId: string, success: boolean }
```

### 5. Subscribe to Real-time Tracking

```typescript
// Start tracking
const unsubscribe = homeownerApi.contractors.subscribeToContractorLocation(
  contractorId,
  (update) => {
    console.log(`Contractor is ${update.eta} minutes away`);
    console.log(`Status: ${update.status}`);
  },
  (error) => {
    console.error("Tracking error:", error);
  },
);

// Stop tracking when done
unsubscribe();
```

### 6. Watch Location Changes

```typescript
const watchId = homeownerApi.geolocation.watchLocation(
  (location) => {
    console.log("Location updated:", location);
    // Re-fetch nearby contractors on location change
  },
  (error) => {
    console.error("Location error:", error);
  },
);

// Stop watching when done
homeownerApi.geolocation.stopWatchingLocation(watchId);
```

## Component Integration

### ContractorMapDashboard Component

The new `ContractorMapDashboard` component provides:

1. **Location Section** (Left sidebar)
   - Auto-detect button
   - Custom location input
   - Current location display
   - Location accuracy info

2. **Contractors List** (Main area)
   - Sorted by distance/ETA
   - Status badges (Available/On-Site/Offline)
   - Rating and review count
   - Quote price display
   - Appointment slot selection
   - "Make a Request" button
   - "Track" button for real-time tracking

3. **Live Tracking Widget** (Bottom right)
   - Shows contractor name
   - Current ETA
   - Live location address
   - Close button to stop tracking

### Usage in Routes

```typescript
import ContractorMapDashboard from "@/components/ContractorMapDashboard";

// Add to routing
<Route path="/contractors" element={<ContractorMapDashboard />} />
```

## ESLint Error Fixes

### Fixed: `@typescript-eslint/no-explicit-any`

**Before:**

```typescript
for (let i = (event as any).resultIndex; i < event.results.length; i++) {
```

**After:**

```typescript
const startIndex = (event as SpeechRecognitionEvent & { resultIndex: number }).resultIndex || 0;
for (let i = startIndex; i < event.results.length; i++) {
```

This properly types the `resultIndex` property that exists on `SpeechRecognitionEvent` at runtime but isn't in the TypeScript definition.

## Backend Implementation Checklist

For the backend, you'll need to implement:

### 1. Location Services

- [ ] Reverse geocoding endpoint (Google Maps/OpenCage API)
- [ ] Geohashing for efficient location queries
- [ ] Location update streaming via WebSocket

### 2. Contractor Management

- [ ] Real-time contractor status updates
- [ ] Location tracking database schema
- [ ] Appointment slot management system
- [ ] Distance calculation (Haversine formula)

### 3. Database Schema Updates

```sql
-- Add to contractor_profiles table
ALTER TABLE contractor_profiles ADD COLUMN (
  current_latitude DECIMAL(10, 8),
  current_longitude DECIMAL(11, 8),
  status VARCHAR(20) DEFAULT 'available',
  last_location_update TIMESTAMP,
  appointment_slots JSONB
);

-- New location history table
CREATE TABLE contractor_location_history (
  id SERIAL PRIMARY KEY,
  contractor_id INTEGER REFERENCES contractor_profiles(id),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(20)
);

-- New appointment slots table
CREATE TABLE appointment_slots (
  id SERIAL PRIMARY KEY,
  contractor_id INTEGER REFERENCES contractor_profiles(id),
  date DATE,
  time TIME,
  available BOOLEAN DEFAULT true
);
```

### 4. WebSocket Implementation

```typescript
// Example: Express + ws library
import WebSocket from "ws";
import { Server } from "http";

export function setupLocationTracking(server: Server) {
  const wss = new WebSocket.Server({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    if (request.url.startsWith("/api/contractors/")) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        handleContractorLocationStream(ws, request);
      });
    }
  });
}

function handleContractorLocationStream(ws: WebSocket, request: any) {
  // Parse contractor ID from URL
  // Subscribe to database updates
  // Send location updates to client every 5 seconds
}
```

## Database Queries

### Get Nearby Contractors

```sql
SELECT
  cp.id, cp.name, cp.rating, cp.review_count,
  cp.current_latitude, cp.current_longitude,
  cp.status, cp.appointment_slots,
  -- Calculate distance using Haversine formula
  (6371 * acos(cos(radians(?)) * cos(radians(cp.current_latitude)) *
   cos(radians(cp.current_longitude) - radians(?)) +
   sin(radians(?)) * sin(radians(cp.current_latitude)))) AS distance
FROM contractor_profiles cp
WHERE cp.status != 'offline'
HAVING distance < ?
ORDER BY distance ASC;
```

## Testing Guide

### Manual Testing Checklist

- [ ] Enable browser location services
- [ ] Click "Use My Location" and verify location is detected
- [ ] Verify contractors are sorted by distance
- [ ] Click on contractor to view details
- [ ] Select appointment slot
- [ ] Click "Make a Request" button
- [ ] Verify booking is created
- [ ] Verify redirect to tracking page
- [ ] Test "Track" button to start real-time tracking
- [ ] Verify contractor location updates in real-time
- [ ] Test custom location input
- [ ] Test offline contractor status (grayed out)

### API Testing

```bash
# Test location detection
curl -X POST http://localhost:5000/api/location/reverse-geocode \
  -H "Content-Type: application/json" \
  -d '{"latitude": -33.9249, "longitude": 18.4241}'

# Test nearby contractors
curl -X POST http://localhost:5000/api/contractors/nearby \
  -H "Content-Type: application/json" \
  -d '{
    "location": "-33.9249,18.4241",
    "type": "plumber",
    "radius": 50,
    "geoLocation": {"latitude": -33.9249, "longitude": 18.4241}
  }'

# Test booking creation
curl -X POST http://localhost:5000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "contractorId": 1,
    "reportId": "report-123",
    "estimatedCost": 2500,
    "location": "123 Main St",
    "appointmentSlot": "09:00 AM"
  }'
```

## Privacy & Security Considerations

1. **Location Data Privacy**
   - Only track location with explicit user consent
   - Stop tracking when user closes the page
   - Don't store location history indefinitely
   - Encrypt location data in transit (HTTPS/WSS)

2. **User Authentication**
   - Verify user identity before accessing location data
   - Verify contractor identity for WebSocket updates
   - Use JWT tokens for WebSocket authentication

3. **Rate Limiting**
   - Limit location update frequency (every 5 seconds minimum)
   - Limit nearby contractors requests (1 per minute)
   - Implement CORS restrictions

## Browser Compatibility

| Feature           | Chrome   | Firefox  | Safari   | Edge     |
| ----------------- | -------- | -------- | -------- | -------- |
| Geolocation API   | ✅       | ✅       | ✅       | ✅       |
| WebSocket         | ✅       | ✅       | ✅       | ✅       |
| Reverse Geocoding | ✅ (API) | ✅ (API) | ✅ (API) | ✅ (API) |

## Deployment Notes

### Environment Variables

```bash
# .env
VITE_GOOGLE_MAPS_API_KEY=your_api_key
VITE_LOCATION_API_URL=https://api.example.com
VITE_WS_URL=wss://api.example.com
```

### Production Considerations

- Use HTTPS/WSS for location data
- Implement rate limiting on WebSocket connections
- Cache reverse geocoding results
- Use CDN for static assets
- Monitor location update frequency

## Future Enhancements

1. **Map Visualization**: Integrate Google Maps to show contractor locations
2. **Route Optimization**: Calculate optimal route for contractors
3. **Rating System**: Show contractor ratings and reviews
4. **Insurance Integration**: Verify contractor insurance status
5. **Payment Integration**: Process payments in-app
6. **Chat System**: Direct communication with contractors
7. **Historical Tracking**: Store location history for dispute resolution
8. **Multi-Contractor Booking**: Request multiple contractors simultaneously
