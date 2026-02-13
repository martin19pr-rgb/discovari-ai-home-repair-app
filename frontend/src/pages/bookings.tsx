import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { CalendarIcon, Clock, MapPin, CheckCircle, MessageSquare } from 'lucide-react';
import { apiService, AppointmentSlot, Booking, Contractor } from '@/services/apiService';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useWorkflow } from '@/contexts/WorkflowContext';
import { parseAppointmentTime, generateSchedulingResponse } from '@/services/aiService';
import AppointmentSlotPicker from '@/components/AppointmentSlotPicker';

export default function BookingsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();

  const contractorId = location.state?.contractorId;
  const damageReportId = location.state?.damageReportId;

  const [contractor, setContractor] = useState<Contractor | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<AppointmentSlot | null>(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(!!contractorId);
  const { updateWorkflow } = useWorkflow();

  // Available time slots
  const timeSlots = [
    '08:00', '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00',
  ];

  useEffect(() => {
    if (contractorId) {
      loadContractor();
    }
  }, [contractorId]);

  const loadContractor = async () => {
    try {
      setIsLoading(true);
      if (contractorId) {
        const contractorData = await apiService.getContractorById(contractorId);
        setContractor(contractorData);
      }
      setIsLoading(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to load contractor details.',
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };

  const handleSelectSlot = (slot: AppointmentSlot) => {
    setSelectedSlot(slot);
    const slotStart = new Date(slot.start_time);
    if (!Number.isNaN(slotStart.getTime())) {
      setSelectedDate(slotStart);
      setSelectedTime(format(slotStart, 'HH:mm'));
    }
  };

  const handleVoiceCommand = (command: string, transcript: string) => {
    if (command === 'schedule') {
      // Use enhanced AI parsing
      const parsed = parseAppointmentTime(transcript);
      
      if (parsed.date) {
        setSelectedDate(parsed.date);
      }
      
      if (parsed.time) {
        // Ensure time format matches our slots (HH:MM)
        setSelectedTime(parsed.time);
      }

      // Generate and speak response
      const response = generateSchedulingResponse(parsed, timeSlots);
      toast({
        title: 'Voice Scheduling',
        description: response,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedDate || !selectedTime || !contractorId || !damageReportId) {
      toast({
        title: 'Missing information',
        description: 'Please select a date and time for the appointment.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const booking: Booking = {
        damage_report_id: damageReportId,
        contractor_id: contractorId,
        scheduled_date: format(selectedDate, 'yyyy-MM-dd'),
        scheduled_time: selectedTime,
        notes,
        status: 'scheduled',
      };

      const result = await apiService.createBooking(booking);

      // Update workflow
      updateWorkflow({
        hasBooking: true,
        bookingId: result.id || '',
      });

      toast({
        title: 'Booking confirmed!',
        description: `Appointment scheduled for ${format(selectedDate, 'PPP')} at ${selectedTime}`,
      });

      // Smooth transition to tracking page
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        if (result.id) {
          navigate(`/app/tracking/${result.id}`, {
            state: { booking: result },
          });
        } else {
          navigate('/app/dashboard', {
            state: { booking: result },
          });
        }
      }, 300);
    } catch (error: any) {
      toast({
        title: 'Booking failed',
        description: error.message || 'Failed to create booking. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (!contractorId || !damageReportId) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No contractor selected. Please select a contractor first.
            </p>
            <Button onClick={() => navigate('/contractors')}>
              Browse Contractors
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const slotTime = selectedSlot ? format(new Date(selectedSlot.start_time), 'HH:mm') : null;
  const availableTimes = slotTime && !timeSlots.includes(slotTime)
    ? [slotTime, ...timeSlots]
    : timeSlots;

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Schedule Appointment</h1>
        <p className="text-muted-foreground">
          Choose a date and time for your repair appointment.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Contractor Info */}
        {contractor && (
          <Card>
            <CardHeader>
              <CardTitle>{contractor.business_name}</CardTitle>
              <CardDescription>Selected Contractor</CardDescription>
            </CardHeader>
          </Card>
        )}

        {contractorId && (
          <AppointmentSlotPicker
            contractorId={contractorId}
            selectedSlot={selectedSlot}
            onSelect={handleSelectSlot}
          />
        )}

        {/* Date Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Select Date</CardTitle>
            <CardDescription>Choose a date for your appointment</CardDescription>
          </CardHeader>
          <CardContent>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) => date < new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </CardContent>
        </Card>

        {/* Time Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Select Time</CardTitle>
            <CardDescription>Choose a time slot</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedTime} onValueChange={setSelectedTime}>
              <SelectTrigger>
                <SelectValue placeholder="Select a time" />
              </SelectTrigger>
              <SelectContent>
                {availableTimes.map((time) => (
                  <SelectItem key={time} value={time}>
                    {time}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Notes */}
        <Card>
          <CardHeader>
            <CardTitle>Additional Notes (Optional)</CardTitle>
            <CardDescription>Provide any additional information for the contractor</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g., Gate code, parking instructions, etc."
              rows={4}
            />
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(-1)}
          >
            Back
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/messages')}
            className="flex items-center gap-2"
          >
            <MessageSquare className="h-4 w-4" />
            Chat with Contractor
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || !selectedDate || !selectedTime}
            className="flex-1"
          >
            {isSubmitting ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Scheduling...
              </>
            ) : (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Confirm Booking
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
