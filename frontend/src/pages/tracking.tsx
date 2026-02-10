import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare } from 'lucide-react';
import ContractorTracking from '@/components/ContractorTracking';
import { apiService, Booking } from '@/services/apiService';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Link } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';
import BookingTracker from '@/components/BookingTracker';

export default function TrackingPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [contractorId, setContractorId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (bookingId) {
      loadBooking();
    }
  }, [bookingId]);

  const loadBooking = async () => {
    try {
      setIsLoading(true);
      if (!bookingId) {
        setBooking(null);
        setContractorId(null);
        return;
      }

      const bookingData = await apiService.getBookingById(bookingId);
      if (!bookingData) {
        setBooking(null);
        setContractorId(null);
        return;
      }

      setBooking(bookingData);
      setContractorId(bookingData.contractor_id);
    } catch (error: any) {
      console.error('Error loading booking:', error);
      toast({
        title: 'Unable to load booking',
        description: error.message || 'Please try again shortly.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        <LoadingSpinner text="Loading tracking information..." />
      </div>
    );
  }

  if (!booking || !contractorId) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">Booking not found.</p>
            <Button onClick={() => navigate('/app/bookings')}>
              View My Bookings
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Track Your Repair</h1>
        <p className="text-muted-foreground">
          Real-time location and status updates
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Tracking Map */}
        <ContractorTracking 
          contractorId={contractorId}
          bookingId={bookingId}
        />

        {/* Booking Details */}
        <div className="space-y-6">
          {bookingId && (
            <BookingTracker
              bookingId={bookingId}
              onBookingUpdate={(updated) => {
                setBooking(updated);
                setContractorId(updated.contractor_id);
              }}
            />
          )}
          <Card>
            <CardHeader>
              <CardTitle>Booking Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Scheduled Date</p>
                <p className="font-medium">
                  {new Date(`${booking.scheduled_date}T${booking.scheduled_time}`).toLocaleString('en-ZA', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge className="mt-1">
                  {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </Badge>
              </div>

              {booking.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="text-sm">{booking.notes}</p>
                </div>
              )}

              <div className="pt-4 border-t">
                <Button asChild className="w-full" variant="outline">
                  <Link to={`/app/chat?booking=${bookingId}`}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Chat with Contractor
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
