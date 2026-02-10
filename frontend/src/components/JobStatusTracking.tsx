import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { CheckCircle, Clock, AlertCircle, MapPin, User, Wrench, MessageSquare, Phone, Calendar, Star } from 'lucide-react';
import { Badge } from './ui/badge';

type JobStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

type Job = {
  id: string;
  title: string;
  contractor: {
    name: string;
    rating: number;
    image: string;
  };
  date: string;
  time: string;
  address: string;
  status: JobStatus;
  description: string;
  estimatedDuration: string;
  price: number;
};

export function JobStatusTracking() {
  // Mock job data
  const job: Job = {
    id: 'JOB-12345',
    title: 'Bathroom Leak Repair',
    contractor: {
      name: 'John Handyman',
      rating: 4.8,
      image: '/placeholder-contractor.jpg',
    },
    date: 'June 15, 2024',
    time: '10:00 AM - 12:00 PM',
    address: '123 Main St, Apt 4B, New York, NY 10001',
    status: 'scheduled',
    description: 'Repair leak under bathroom sink and replace damaged pipes',
    estimatedDuration: '2 hours',
    price: 150.00,
  };

  const getStatusDetails = (status: JobStatus) => {
    switch (status) {
      case 'scheduled':
        return {
          icon: <Clock className="h-5 w-5 text-blue-500" />,
          text: 'Scheduled',
          color: 'bg-blue-100 text-blue-800',
          nextStep: 'Job will start soon',
        };
      case 'in_progress':
        return {
          icon: <Wrench className="h-5 w-5 text-yellow-500" />,
          text: 'In Progress',
          color: 'bg-yellow-100 text-yellow-800',
          nextStep: 'Your contractor is on the way',
        };
      case 'completed':
        return {
          icon: <CheckCircle className="h-5 w-5 text-green-500" />,
          text: 'Completed',
          color: 'bg-green-100 text-green-800',
          nextStep: 'Job has been completed',
        };
      case 'cancelled':
        return {
          icon: <AlertCircle className="h-5 w-5 text-red-500" />,
          text: 'Cancelled',
          color: 'bg-red-100 text-red-800',
          nextStep: 'This job has been cancelled',
        };
      default:
        return {
          icon: null,
          text: 'Unknown',
          color: 'bg-gray-100 text-gray-800',
          nextStep: '',
        };
    }
  };

  const statusDetails = getStatusDetails(job.status);

  // Mock timeline events
  const timeline = [
    {
      id: 1,
      title: 'Job Requested',
      time: 'June 10, 2024 2:30 PM',
      completed: true,
    },
    {
      id: 2,
      title: 'Contractor Assigned',
      time: 'June 10, 2024 3:45 PM',
      completed: true,
    },
    {
      id: 3,
      title: 'Scheduled',
      time: 'June 15, 2024 10:00 AM',
      completed: job.status === 'scheduled' || job.status === 'in_progress' || job.status === 'completed',
    },
    {
      id: 4,
      title: 'In Progress',
      time: job.status === 'in_progress' ? 'In progress' : 'Pending',
      completed: job.status === 'in_progress' || job.status === 'completed',
    },
    {
      id: 5,
      title: 'Completed',
      time: job.status === 'completed' ? 'Completed on June 15, 2024 11:45 AM' : 'Pending',
      completed: job.status === 'completed',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Job #{job.id}</h1>
          <p className="text-muted-foreground">{job.title}</p>
        </div>
        <Badge className={`${statusDetails.color} px-3 py-1.5 text-sm font-medium`}>
          <div className="flex items-center gap-1.5">
            {statusDetails.icon}
            {statusDetails.text}
          </div>
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Job Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Scheduled Time</p>
                  <p className="text-sm text-muted-foreground">{job.date} • {job.time}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Location</p>
                  <p className="text-sm text-muted-foreground">{job.address}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  <User className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Contractor</p>
                  <p className="text-sm text-muted-foreground">{job.contractor.name}</p>
                  <div className="flex items-center mt-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="ml-1 text-sm">{job.contractor.rating}/5.0</span>
                  </div>
                </div>
              </div>
              
              <div className="pt-2">
                <p className="text-sm font-medium mb-2">Job Description</p>
                <p className="text-sm text-muted-foreground">{job.description}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <div className="absolute left-5 top-0 h-full w-0.5 bg-border" />
                <div className="space-y-6">
                  {timeline.map((event, index) => (
                    <div key={event.id} className="relative flex gap-4">
                      <div className="absolute left-5 top-4 -ml-0.5 h-full w-0.5 bg-border" />
                      <div className={`relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${event.completed ? 'bg-primary' : 'bg-muted'}`}>
                        {event.completed ? (
                          <CheckCircle className="h-5 w-5 text-primary-foreground" />
                        ) : (
                          <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 pb-8">
                        <div className="flex items-center justify-between">
                          <h3 className={`text-sm font-medium ${event.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                            {event.title}
                          </h3>
                          <time className="text-xs text-muted-foreground">
                            {event.time}
                          </time>
                        </div>
                        {index === 0 && job.status === 'in_progress' && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {statusDetails.nextStep}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start gap-2">
                <MessageSquare className="h-4 w-4" />
                Message Contractor
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2">
                <Phone className="h-4 w-4" />
                Call Contractor
              </Button>
              {job.status === 'scheduled' && (
                <Button variant="destructive" className="w-full">
                  Cancel Job
                </Button>
              )}
              {job.status === 'completed' && (
                <Button className="w-full">
                  Leave a Review
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Service Fee</span>
                <span className="text-sm font-medium">${job.price.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Tax</span>
                <span className="text-sm font-medium">${(job.price * 0.1).toFixed(2)}</span>
              </div>
              <div className="border-t pt-3 mt-2">
                <div className="flex justify-between font-medium">
                  <span>Total</span>
                  <span>${(job.price * 1.1).toFixed(2)}</span>
                </div>
              </div>
              {job.status === 'completed' && (
                <div className="pt-2">
                  <Button variant="outline" size="sm" className="w-full">
                    Download Receipt
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
