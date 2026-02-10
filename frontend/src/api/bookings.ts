import { supabase } from "@/lib/supabase";

export async function requestQuote(quoteData: {
  homeownerId: string;
  contractorId: string;
  reportId: string;
  message?: string;
}) {
  const response = await fetch("/api/bookings/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(quoteData),
  });
  if (!response.ok) throw new Error("Failed to request quote");
  return response.json();
}

export async function createBooking(bookingData: {
  homeownerId: string;
  contractorId: string;
  reportId: string;
  appointmentTime: string;
  insuranceSelected?: boolean;
}) {
  const response = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bookingData),
  });
  if (!response.ok) throw new Error("Failed to create booking");
  return response.json();
}

export async function acceptBooking(bookingId: string, contractorId: string) {
  const response = await fetch(`/api/bookings/${bookingId}/accept`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contractorId }),
  });
  if (!response.ok) throw new Error("Failed to accept booking");
  return response.json();
}

export async function updateBookingStatus(
  bookingId: string,
  status: string,
  userId: string,
) {
  const response = await fetch(`/api/bookings/${bookingId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, userId }),
  });
  if (!response.ok) throw new Error("Failed to update booking status");
  return response.json();
}

export async function getUserBookings(
  userId: string,
  role?: "homeowner" | "contractor",
) {
  const url = role
    ? `/api/bookings/user/${userId}?role=${role}`
    : `/api/bookings/user/${userId}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch user bookings");
  return response.json();
}

export async function getBookingDetails(bookingId: string) {
  const response = await fetch(`/api/bookings/${bookingId}`);
  if (!response.ok) throw new Error("Failed to fetch booking details");
  return response.json();
}

// Contractor: Respond with quote
export async function respondWithQuote(
  bookingId: string,
  quoteData: {
    contractorId: string;
    quoteAmount: number;
    estimatedDays: number;
  },
) {
  const response = await fetch(`/api/bookings/${bookingId}/quote`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(quoteData),
  });
  if (!response.ok) throw new Error("Failed to submit quote");
  return response.json();
}

// Contractor: Mark job as complete
export async function completeBooking(bookingId: string, contractorId: string) {
  const response = await fetch(`/api/bookings/${bookingId}/complete`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contractorId }),
  });
  if (!response.ok) throw new Error("Failed to mark job as complete");
  return response.json();
}
