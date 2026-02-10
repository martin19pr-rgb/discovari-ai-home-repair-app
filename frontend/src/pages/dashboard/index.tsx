import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Home, Wrench, MessageSquare, Clock, CheckCircle } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();

  // Mock data - in a real app, this would come from an API
  const activeBookings = [
    { id: 1, title: 'Roof Leak Repair', contractor: 'John D. Roofing', date: '2023-06-15', status: 'Scheduled' },
    { id: 2, title: 'Plumbing Inspection', contractor: 'PlumbPro', date: '2023-06-20', status: 'In Progress' },
  ];

  const recentActivities = [
    { id: 1, type: 'message', title: 'New message from John D. Roofing', time: '2 hours ago' },
    { id: 2, type: 'booking', title: 'Booking confirmed for Plumbing Inspection', time: '1 day ago' },
    { id: 3, type: 'payment', title: 'Payment processed for Roof Leak Repair', time: '2 days ago' },
  ];

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string }> = {
      'Scheduled': { bg: 'bg-blue-100', text: 'text-blue-800' },
      'In Progress': { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      'Completed': { bg: 'bg-green-100', text: 'text-green-800' },
      'Cancelled': { bg: 'bg-red-100', text: 'text-red-800' },
    };
    
    const { bg, text } = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800' };
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bg} ${text}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2 md:flex-row md:items-center md:justify-between md:space-y-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.full_name?.split(' ')[0] || 'User'}</h1>
          <p className="text-muted-foreground">Here's what's happening with your home repairs</p>
        </div>
        <Button asChild>
          <Link to="/report-damage">Report New Damage</Link>
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Repairs</CardTitle>
            <Wrench className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2</div>
            <p className="text-xs text-muted-foreground">+1 from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Quotes</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1</div>
            <p className="text-xs text-muted-foreground">Waiting for your review</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">Unread messages</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <span className="text-muted-foreground">R</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R12,500</div>
            <p className="text-xs text-muted-foreground">+R2,500 from last month</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Active Bookings */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Active Bookings</CardTitle>
            <CardDescription>Your upcoming and in-progress repairs</CardDescription>
          </CardHeader>
          <CardContent>
            {activeBookings.length > 0 ? (
              <div className="space-y-4">
                {activeBookings.map((booking) => (
                  <div key={booking.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">{booking.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {booking.contractor} • {new Date(booking.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(booking.status)}
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/bookings/${booking.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Home className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-2 text-sm font-medium">No active bookings</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Report damage to get started with your first repair.
                </p>
                <div className="mt-6">
                  <Button asChild>
                    <Link to="/report-damage">Report Damage</Link>
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="border-t px-6 py-4">
            <Button variant="ghost" className="w-full" asChild>
              <Link to="/bookings">View all bookings</Link>
            </Button>
          </CardFooter>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest updates on your account</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start">
                  <div className="flex-shrink-0 mt-0.5">
                    {activity.type === 'message' && (
                      <MessageSquare className="h-5 w-5 text-blue-500" />
                    )}
                    {activity.type === 'booking' && (
                      <Clock className="h-5 w-5 text-yellow-500" />
                    )}
                    {activity.type === 'payment' && (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    )}
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-blue-50 border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Need Help?</CardTitle>
            <CardDescription>Our support team is here to help</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" asChild>
              <Link to="/contact">Contact Support</Link>
            </Button>
          </CardFooter>
        </Card>
        <Card className="bg-green-50 border-green-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Insurance</CardTitle>
            <CardDescription>Check your coverage and claims</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" asChild>
              <Link to="/insurance">View Insurance</Link>
            </Button>
          </CardFooter>
        </Card>
        <Card className="bg-purple-50 border-purple-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Refer a Friend</CardTitle>
            <CardDescription>Earn rewards for referring friends</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full">
              Get Referral Link
            </Button>
          </CardFooter>
        </Card>
        <Card className="bg-amber-50 border-amber-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Home Maintenance</CardTitle>
            <CardDescription>Schedule regular maintenance</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full">
              Schedule Now
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
