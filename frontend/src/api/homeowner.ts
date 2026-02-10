// API service for homeowner damage analysis and contractor matching

// Geolocation and tracking types
interface GeoLocation {
  latitude: number;
  longitude: number;
  address?: string;
  accuracy?: number;
  timestamp: number;
}

interface DamageAnalysisRequest {
  imageUrl: string;
  description: string;
  location: string;
  geoLocation?: GeoLocation;
}

interface DamageAnalysisResponse {
  damageType: string;
  severity: "low" | "medium" | "high";
  estimatedCostRange: {
    min: number;
    max: number;
  };
  materials: string[];
  description: string;
  insuranceCoverage: boolean;
}

interface PricingResponse {
  baseCost: number;
  severityMultiplier: number;
  finalEstimate: number;
  insuranceDiscount: number;
  insuranceAdjustedPrice: number;
}

// Contractor with location and availability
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
  status: "available" | "on-site" | "offline" | "en-route" | "arrived";
  currentAddress?: string;
  appointmentSlots: string[]; // Available time slots
  phoneNumber?: string;
}

interface NearbyContractorsRequest {
  location: string;
  type: string;
  radius: number;
  geoLocation?: GeoLocation;
}

interface ContractorTrackingUpdate {
  contractorId: number;
  latitude: number;
  longitude: number;
  eta: number;
  status: "available" | "on-site" | "offline" | "en-route" | "arrived";
  timestamp: number;
}

export const homeownerApi = {
  geolocation: {
    // Get current user location
    getCurrentLocation: async (): Promise<GeoLocation> => {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Geolocation not supported"));
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude, accuracy } = position.coords;
            resolve({
              latitude,
              longitude,
              accuracy,
              timestamp: Date.now(),
            });
          },
          (error: GeolocationPositionError) => {
            console.error("Geolocation error:", error);
            const errorMessage = new Error(
              `Geolocation error: ${error.message}`,
            );
            errorMessage.name = error.code?.toString() || "GeolocationError";
            reject(errorMessage);
          },
          {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0,
          },
        );
      });
    },

    // Reverse geocode coordinates to address
    getAddressFromCoordinates: async (
      latitude: number,
      longitude: number,
    ): Promise<string> => {
      try {
        const response = await fetch(
          `/api/location/reverse-geocode?lat=${latitude}&lng=${longitude}`,
        );
        if (!response.ok) throw new Error("Geocoding failed");
        const data = await response.json();
        return data.address || `${latitude}, ${longitude}`;
      } catch (error) {
        console.error("Reverse geocoding error:", error);
        return `${latitude}, ${longitude}`;
      }
    },

    // Watch location with updates
    watchLocation: (
      onLocationChange: (location: GeoLocation) => void,
      onError?: (error: Error) => void,
    ): number => {
      if (!navigator.geolocation) {
        onError?.(new Error("Geolocation not supported"));
        return -1;
      }

      return navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          onLocationChange({
            latitude,
            longitude,
            accuracy,
            timestamp: Date.now(),
          });
        },
        (error: GeolocationPositionError) => {
          console.error("Geolocation watch error:", error);
          const errorObj = new Error(
            `Geolocation error: ${error.message || "Unknown"}`,
          );
          errorObj.name = error.code?.toString() || "GeolocationError";
          onError?.(errorObj);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
        },
      );
    },

    // Stop watching location
    stopWatchingLocation: (watchId: number) => {
      if (watchId > 0) {
        navigator.geolocation.clearWatch(watchId);
      }
    },
  },

  damage: {
    // Analyze damage image using AI
    analyzeDamage: async (
      request: DamageAnalysisRequest,
    ): Promise<DamageAnalysisResponse> => {
      try {
        const response = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          throw new Error("Failed to analyze damage");
        }

        return await response.json();
      } catch (error) {
        console.error("Damage analysis error:", error);
        throw error;
      }
    },

    // Get pricing estimate with insurance
    getPricing: async (
      damageType: string,
      severity: string,
      location: string,
    ): Promise<PricingResponse> => {
      try {
        const response = await fetch("/api/pricing/estimate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            damageType,
            severity,
            location,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to get pricing");
        }

        return await response.json();
      } catch (error) {
        console.error("Pricing error:", error);
        throw error;
      }
    },
  },

  contractors: {
    // Get contractors near location with tracking
    getNearbyContractors: async (
      request: NearbyContractorsRequest,
    ): Promise<Contractor[]> => {
      try {
        const response = await fetch("/api/contractors/nearby", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          throw new Error("Failed to fetch contractors");
        }

        return await response.json();
      } catch (error) {
        console.error("Contractors fetch error:", error);
        throw error;
      }
    },

    // Get contractor availability and appointment slots
    getAvailability: async (
      contractorId: number,
      date: string,
    ): Promise<string[]> => {
      try {
        const response = await fetch(
          `/api/contractors/${contractorId}/availability?date=${date}`,
        );
        if (!response.ok) throw new Error("Failed to fetch availability");
        const data = await response.json();
        return data.slots || [];
      } catch (error) {
        console.error("Availability fetch error:", error);
        return [];
      }
    },

    // Get real-time contractor location
    getContractorLocation: async (
      contractorId: number,
    ): Promise<ContractorTrackingUpdate> => {
      try {
        const response = await fetch(
          `/api/contractors/${contractorId}/location`,
        );
        if (!response.ok)
          throw new Error("Failed to fetch contractor location");
        return await response.json();
      } catch (error) {
        console.error("Contractor location error:", error);
        throw error;
      }
    },

    // Subscribe to contractor location updates via WebSocket
    subscribeToContractorLocation: (
      contractorId: number,
      onUpdate: (update: ContractorTrackingUpdate) => void,
      onError?: (error: Error) => void,
    ): (() => void) => {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/contractors/${contractorId}/location/stream`;

      try {
        const ws = new WebSocket(wsUrl);

        ws.onmessage = (event) => {
          try {
            const update = JSON.parse(event.data);
            onUpdate(update);
          } catch (err) {
            console.error("Failed to parse location update:", err);
          }
        };

        ws.onerror = (event) => {
          onError?.(new Error("WebSocket error"));
        };

        // Return unsubscribe function
        return () => {
          ws.close();
        };
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
        return () => {};
      }
    },
  },

  bookings: {
    // Create booking request with location
    createBooking: async (bookingData: {
      contractorId: number;
      reportId: string;
      estimatedCost: number;
      location: string;
      geoLocation?: GeoLocation;
      appointmentSlot?: string;
      description: string;
    }) => {
      try {
        const response = await fetch("/api/bookings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(bookingData),
        });

        if (!response.ok) {
          throw new Error("Failed to create booking");
        }

        return await response.json();
      } catch (error) {
        console.error("Booking creation error:", error);
        throw error;
      }
    },

    // Get booking status and contractor tracking
    getBooking: async (bookingId: string) => {
      try {
        const response = await fetch(`/api/bookings/${bookingId}`);

        if (!response.ok) {
          throw new Error("Failed to fetch booking");
        }

        return await response.json();
      } catch (error) {
        console.error("Booking fetch error:", error);
        throw error;
      }
    },
  },

  payment: {
    // Create payment intent
    createPaymentIntent: async (
      amount: number,
      bookingId: string,
      currency: string = "ZAR",
    ) => {
      try {
        const response = await fetch("/api/payments/intent", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount,
            bookingId,
            currency,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to create payment intent");
        }

        return await response.json();
      } catch (error) {
        console.error("Payment intent error:", error);
        throw error;
      }
    },

    // Confirm payment
    confirmPayment: async (
      paymentIntentId: string,
      paymentMethodId: string,
    ) => {
      try {
        const response = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            paymentIntentId,
            paymentMethodId,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to confirm payment");
        }

        return await response.json();
      } catch (error) {
        console.error("Payment confirmation error:", error);
        throw error;
      }
    },
  },

  ratings: {
    // Submit rating and review
    submitRating: async (
      bookingId: string,
      rating: number,
      review: string,
      contractorId: number,
    ) => {
      try {
        const response = await fetch("/api/ratings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            bookingId,
            contractorId,
            rating,
            review,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to submit rating");
        }

        return await response.json();
      } catch (error) {
        console.error("Rating submission error:", error);
        throw error;
      }
    },
  },

  voice: {
    // Analyze voice input with Groq AI
    analyzeVoiceInput: async (transcript: string) => {
      try {
        const response = await fetch("/api/voice/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ transcript }),
        });

        if (!response.ok) {
          throw new Error("Failed to analyze voice input");
        }

        return await response.json();
      } catch (error) {
        console.error("Voice analysis error:", error);
        // Return fallback response if API fails
        return {
          intent: "unknown",
          response:
            "I understand. Could you provide more details about what you need?",
          action: undefined,
        };
      }
    },

    // Convert text to speech (pre-generated)
    synthesizeSpeech: async (text: string) => {
      try {
        const response = await fetch("/api/voice/synthesize", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text }),
        });

        if (!response.ok) {
          throw new Error("Failed to synthesize speech");
        }

        const audioBlob = await response.blob();
        return URL.createObjectURL(audioBlob);
      } catch (error) {
        console.error("Speech synthesis error:", error);
        return null;
      }
    },

    // Get available voice commands
    getAvailableCommands: async () => {
      return [
        {
          command: "find a contractor",
          intent: "find_contractor",
          description: "Search for nearby contractors",
        },
        {
          command: "book a repair",
          intent: "book_repair",
          description: "Book a repair appointment",
        },
        {
          command: "track contractor",
          intent: "track_contractor",
          description: "Track your assigned contractor",
        },
        {
          command: "add insurance",
          intent: "add_insurance",
          description: "Add insurance coverage",
        },
        {
          command: "estimate cost",
          intent: "estimate_cost",
          description: "Get cost estimate for repair",
        },
        {
          command: "describe damage",
          intent: "describe_damage",
          description: "Describe the damage to property",
        },
      ];
    },
  },
};

export default homeownerApi;
