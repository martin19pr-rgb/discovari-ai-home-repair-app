import { useState, useEffect } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Wallet,
  CreditCard,
  Settings,
  MessageSquare,
  Zap,
  Download,
  DollarSign,
  MapPin,
  Calendar,
  FileText,
} from "lucide-react";

type JobStatus = "pending" | "in_progress" | "completed" | "disputed";
type BookingStatus = "requested" | "accepted" | "declined" | "in_progress" | "completed" | "disputed";

interface Booking {
  id: string;
  homeownerId: string;
  homeownerName: string;
  address: string;
  jobType: string;
  description: string;
  jobDate: string;
  estimatedAmount?: number;
  status: BookingStatus;
  createdAt: string;
  rating?: number;
}

interface Job {
  id: string;
  bookingId: string;
  status: JobStatus;
  homeownerName: string;
  jobType: string;
  address: string;
  amount: number;
  startDate: string;
  estimatedCompletionDate: string;
  completionDate?: string;
  progress: number;
}

interface Complaint {
  id: string;
  jobId: string;
  homeownerName: string;
  jobType: string;
  description: string;
  createdAt: string;
  status: "open" | "acknowledged" | "resolved" | "refunded";
  refundAmount?: number;
}

interface Payment {
  id: string;
  jobId: string;
  homeownerName: string;
  amount: number;
  paymentDate: string;
  status: "pending" | "completed" | "refunded";
  method: string;
  invoice?: string;
}

interface WalletInfo {
  balance: number;
  totalEarnings: number;
  pendingPayments: number;
  withdrawals: Array<{
    id: string;
    amount: number;
    date: string;
    status: "pending" | "completed" | "failed";
  }>;
}

interface AutoSettings {
  autoAcceptEnabled: boolean;
  minRating: number;
  maxConcurrentJobs: number;
  acceptedJobTypes: string[];
  autoDeclineOutOfArea: boolean;
  maxDistance: number;
}

export function ContractorDashboard() {
  const { userId } = useAuth();
  const { user } = useUser();
  const navigate = useNavigate();
  const contractorId = userId;

  // State Management
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [wallet, setWallet] = useState<WalletInfo>({
    balance: 1250,
    totalEarnings: 3500,
    pendingPayments: 500,
    withdrawals: [],
  });
  const [autoSettings, setAutoSettings] = useState<AutoSettings>({
    autoAcceptEnabled: false,
    minRating: 4.0,
    maxConcurrentJobs: 5,
    acceptedJobTypes: ["plumbing", "electrical", "carpentry", "general-repair"],
    autoDeclineOutOfArea: true,
    maxDistance: 50,
  });
  const [loading, setLoading] = useState(true);
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [selectedTab, setSelectedTab] = useState("overview");

  // Fetch dashboard data
  useEffect(() => {
    fetchDashboardData();
  }, [contractorId]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Replace these with actual API calls when backend is ready
      // const bookingsRes = await fetch(`/api/bookings?contractorId=${contractorId}`);
      // const jobsRes = await fetch(`/api/jobs?contractorId=${contractorId}`);
      
      // Mock data for demonstration
      setBookings([
        {
          id: "b1",
          homeownerId: "h1",
          homeownerName: "John Doe",
          address: "123 Main St, New York, NY",
          jobType: "Electrical Repair",
          description: "Broken circuit breaker",
          jobDate: new Date().toISOString(),
          estimatedAmount: 250,
          status: "requested",
          createdAt: new Date().toISOString(),
        },
      ]);
      setJobs([
        {
          id: "j1",
          bookingId: "b1",
          status: "in_progress",
          homeownerName: "John Doe",
          jobType: "Electrical Repair",
          address: "123 Main St",
          amount: 250,
          startDate: new Date().toISOString(),
          estimatedCompletionDate: new Date(Date.now() + 86400000).toISOString(),
          progress: 65,
        },
      ]);
      setPayments([
        {
          id: "p1",
          jobId: "j1",
          homeownerName: "John Doe",
          amount: 250,
          paymentDate: new Date().toISOString(),
          status: "completed",
          method: "credit_card",
        },
      ]);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handlers
  const handleAcceptBooking = async (bookingId: string) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractorId }),
      });
      if (!response.ok) throw new Error("Failed to accept booking");
      
      setBookings(bookings.map(b => 
        b.id === bookingId ? { ...b, status: "accepted" } : b
      ));
    } catch (error) {
      console.error("Error accepting booking:", error);
    }
  };

  const handleDeclineBooking = async (bookingId: string) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}/decline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractorId }),
      });
      if (!response.ok) throw new Error("Failed to decline booking");
      
      setBookings(bookings.filter(b => b.id !== bookingId));
    } catch (error) {
      console.error("Error declining booking:", error);
    }
  };

  const handleCompleteJob = async (jobId: string) => {
    try {
      const response = await fetch(`/api/jobs/${jobId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractorId }),
      });
      if (!response.ok) throw new Error("Failed to complete job");
      
      setJobs(jobs.map(j =>
        j.id === jobId
          ? { ...j, status: "completed", completionDate: new Date().toISOString() }
          : j
      ));
    } catch (error) {
      console.error("Error completing job:", error);
    }
  };

  const handleResolveComplaint = async (complaintId: string) => {
    try {
      const response = await fetch(`/api/complaints/${complaintId}/resolve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved", contractorId }),
      });
      if (!response.ok) throw new Error("Failed to resolve complaint");
      
      setComplaints(complaints.map(c =>
        c.id === complaintId ? { ...c, status: "resolved" } : c
      ));
    } catch (error) {
      console.error("Error resolving complaint:", error);
    }
  };

  const handleSaveAutoSettings = async () => {
    try {
      const response = await fetch(`/api/contractors/${contractorId}/auto-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(autoSettings),
      });
      if (!response.ok) throw new Error("Failed to save settings");
    } catch (error) {
      console.error("Error saving settings:", error);
    }
  };

  const handleRequestWithdrawal = async () => {
    if (!withdrawalAmount || parseFloat(withdrawalAmount) <= 0) return;
    
    try {
      const response = await fetch(`/api/wallet/${contractorId}/withdrawal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parseFloat(withdrawalAmount) }),
      });
      if (!response.ok) throw new Error("Failed to request withdrawal");
      
      setWithdrawalAmount("");
      await fetchDashboardData();
    } catch (error) {
      console.error("Error requesting withdrawal:", error);
    }
  };

  // Calculations
  const pendingBookings = bookings.filter(b => b.status === "requested");
  const acceptedBookings = bookings.filter(b => b.status === "accepted");
  const activeJobs = jobs.filter(j => j.status === "in_progress");
  const completedJobs = jobs.filter(j => j.status === "completed");
  const openComplaints = complaints.filter(c => c.status === "open");
  
  const stats = {
    totalBookings: bookings.length,
    pendingBookings: pendingBookings.length,
    activeJobs: activeJobs.length,
    completedJobs: completedJobs.length,
    totalEarnings: wallet.totalEarnings,
    walletBalance: wallet.balance,
    openComplaints: openComplaints.length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Zap className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Contractor Dashboard</h1>
            <p className="text-gray-600 mt-1">Welcome back, {user?.firstName}!</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/")}>
              View Profile
            </Button>
            <Button variant="outline" onClick={() => setSelectedTab("settings")}>
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Clock size={16} />
                Pending Bookings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{stats.pendingBookings}</div>
              <p className="text-xs text-gray-500 mt-1">Awaiting your response</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Zap size={16} />
                Active Jobs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-600">{stats.activeJobs}</div>
              <p className="text-xs text-gray-500 mt-1">In progress</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <CheckCircle size={16} />
                Completed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{stats.completedJobs}</div>
              <p className="text-xs text-gray-500 mt-1">Total jobs</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Wallet size={16} />
                Wallet Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">${stats.walletBalance}</div>
              <p className="text-xs text-gray-500 mt-1">Available funds</p>
            </CardContent>
          </Card>
        </div>

        {/* Alerts */}
        {openComplaints.length > 0 && (
          <Alert className="bg-red-50 border-red-200">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              You have {openComplaints.length} open complaint(s) that need attention.
            </AlertDescription>
          </Alert>
        )}

        {/* Main Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 lg:grid-cols-7">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="bookings">
              Bookings ({stats.pendingBookings})
            </TabsTrigger>
            <TabsTrigger value="jobs">Jobs ({stats.activeJobs})</TabsTrigger>
            <TabsTrigger value="complaints">Complaints ({stats.openComplaints})</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="wallet">Wallet</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Recent Bookings */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Booking Requests</CardTitle>
                  <CardDescription>Latest opportunities</CardDescription>
                </CardHeader>
                <CardContent>
                  {pendingBookings.length === 0 ? (
                    <p className="text-gray-500 text-sm">No pending bookings</p>
                  ) : (
                    <div className="space-y-3">
                      {pendingBookings.slice(0, 3).map(booking => (
                        <div key={booking.id} className="flex items-between p-3 border rounded-lg hover:bg-gray-50">
                          <div className="flex-1">
                            <p className="font-semibold text-sm">{booking.jobType}</p>
                            <p className="text-xs text-gray-600">{booking.homeownerName}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              <MapPin className="h-3 w-3 inline mr-1" />
                              {booking.address}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-sm text-green-600">
                              ${booking.estimatedAmount}
                            </p>
                            <Button size="sm" variant="default" className="mt-1" onClick={() => handleAcceptBooking(booking.id)}>
                              Accept
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Active Jobs */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active Jobs</CardTitle>
                  <CardDescription>Currently working on</CardDescription>
                </CardHeader>
                <CardContent>
                  {activeJobs.length === 0 ? (
                    <p className="text-gray-500 text-sm">No active jobs</p>
                  ) : (
                    <div className="space-y-3">
                      {activeJobs.slice(0, 3).map(job => (
                        <div key={job.id} className="p-3 border rounded-lg">
                          <div className="flex items-between mb-2">
                            <div>
                              <p className="font-semibold text-sm">{job.jobType}</p>
                              <p className="text-xs text-gray-600">{job.homeownerName}</p>
                            </div>
                            <Badge variant={job.progress >= 75 ? "default" : "secondary"}>
                              {job.progress}% Complete
                            </Badge>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all"
                              style={{ width: `${job.progress}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Earnings Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Earnings Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">This Month</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      ${payments
                        .filter(p => p.status === "completed")
                        .reduce((sum, p) => sum + p.amount, 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Earnings</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      ${stats.totalEarnings}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Pending Payments</p>
                    <p className="text-2xl font-bold text-amber-600 mt-1">
                      ${wallet.pendingPayments}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Bookings Tab */}
          <TabsContent value="bookings" className="space-y-4">
            {pendingBookings.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No pending booking requests at the moment.</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Update your auto-accept settings to receive more bookings
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {pendingBookings.map(booking => (
                  <Card key={booking.id} className="overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{booking.jobType}</h3>
                          <p className="text-sm text-gray-600 mt-1">{booking.homeownerName}</p>
                          <div className="flex gap-4 mt-3 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {booking.address}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {new Date(booking.jobDate).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mt-3 bg-gray-50 p-2 rounded">
                            {booking.description}
                          </p>
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-2xl font-bold text-green-600">
                            ${booking.estimatedAmount}
                          </p>
                          <div className="flex gap-2 mt-4">
                            <Button
                              size="sm"
                              onClick={() => handleAcceptBooking(booking.id)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeclineBooking(booking.id)}
                            >
                              Decline
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Jobs Tab */}
          <TabsContent value="jobs" className="space-y-4">
            {activeJobs.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Zap className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No active jobs right now.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {activeJobs.map(job => (
                  <Card key={job.id} className="overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{job.jobType}</h3>
                          <p className="text-sm text-gray-600 mt-1">{job.homeownerName}</p>
                          <div className="flex gap-4 mt-3 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {job.address}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              Due {new Date(job.estimatedCompletionDate).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="mt-3">
                            <div className="flex justify-between mb-1">
                              <span className="text-sm font-medium">Progress</span>
                              <span className="text-sm text-gray-600">{job.progress}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full transition-all"
                                style={{ width: `${job.progress}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-2xl font-bold text-gray-900">
                            ${job.amount}
                          </p>
                          <Badge className="mt-2 block text-center">{job.status}</Badge>
                          <Button
                            size="sm"
                            className="mt-3 w-full bg-green-600 hover:bg-green-700"
                            onClick={() => handleCompleteJob(job.id)}
                          >
                            Mark Complete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Complaints Tab */}
          <TabsContent value="complaints" className="space-y-4">
            {complaints.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle className="h-12 w-12 text-green-300 mx-auto mb-4" />
                  <p className="text-gray-500">No complaints at the moment.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {complaints.map(complaint => (
                  <Card key={complaint.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{complaint.jobType}</h3>
                            <Badge variant={complaint.status === "open" ? "destructive" : "default"}>
                              {complaint.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">{complaint.homeownerName}</p>
                          <p className="text-sm text-gray-700 mt-2 bg-gray-50 p-2 rounded">
                            {complaint.description}
                          </p>
                        </div>
                        {complaint.status === "open" && (
                          <Button
                            size="sm"
                            className="ml-4"
                            onClick={() => handleResolveComplaint(complaint.id)}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-4">
            {payments.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CreditCard className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No payments yet.</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Payment History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {payments.map(payment => (
                      <div key={payment.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{payment.homeownerName}</p>
                          <p className="text-xs text-gray-600">
                            {new Date(payment.paymentDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm text-green-600">${payment.amount}</p>
                          <Badge variant={payment.status === "completed" ? "default" : "secondary"}>
                            {payment.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Wallet Tab */}
          <TabsContent value="wallet" className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Available Balance</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-green-600">${wallet.balance}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Total Earnings</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-blue-600">${wallet.totalEarnings}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Pending Payments</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-amber-600">${wallet.pendingPayments}</p>
                </CardContent>
              </Card>
            </div>

            {/* Withdrawal Request */}
            <Card>
              <CardHeader>
                <CardTitle>Request Withdrawal</CardTitle>
                <CardDescription>
                  Minimum withdrawal: $50. Processing time: 2-5 business days
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <div className="flex gap-2">
                    <Input
                      id="amount"
                      type="number"
                      placeholder="Enter amount"
                      value={withdrawalAmount}
                      onChange={e => setWithdrawalAmount(e.target.value)}
                      min="50"
                      max={wallet.balance}
                    />
                    <Button onClick={handleRequestWithdrawal} disabled={!withdrawalAmount}>
                      <Download className="h-4 w-4 mr-2" />
                      Request
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Withdrawal History */}
            {wallet.withdrawals.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Withdrawal History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {wallet.withdrawals.map(wd => (
                      <div key={wd.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-semibold text-sm">${wd.amount}</p>
                          <p className="text-xs text-gray-600">
                            {new Date(wd.date).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={wd.status === "completed" ? "default" : "secondary"}>
                          {wd.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Auto-Accept Settings</CardTitle>
                <CardDescription>
                  Automatically accept booking requests based on your preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-accept">Enable Auto-Accept</Label>
                    <Switch
                      id="auto-accept"
                      checked={autoSettings.autoAcceptEnabled}
                      onCheckedChange={checked =>
                        setAutoSettings({ ...autoSettings, autoAcceptEnabled: checked })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="min-rating">Minimum Homeowner Rating</Label>
                    <Input
                      id="min-rating"
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={autoSettings.minRating}
                      onChange={e =>
                        setAutoSettings({
                          ...autoSettings,
                          minRating: parseFloat(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="max-jobs">Max Concurrent Jobs</Label>
                    <Input
                      id="max-jobs"
                      type="number"
                      min="1"
                      value={autoSettings.maxConcurrentJobs}
                      onChange={e =>
                        setAutoSettings({
                          ...autoSettings,
                          maxConcurrentJobs: parseInt(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="max-distance">Max Distance (miles)</Label>
                    <Input
                      id="max-distance"
                      type="number"
                      min="1"
                      value={autoSettings.maxDistance}
                      onChange={e =>
                        setAutoSettings({
                          ...autoSettings,
                          maxDistance: parseInt(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="out-of-area">Decline out-of-area requests</Label>
                    <Switch
                      id="out-of-area"
                      checked={autoSettings.autoDeclineOutOfArea}
                      onCheckedChange={checked =>
                        setAutoSettings({
                          ...autoSettings,
                          autoDeclineOutOfArea: checked,
                        })
                      }
                    />
                  </div>

                  <Button onClick={handleSaveAutoSettings} className="w-full mt-4">
                    Save Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Contractor Dashboard</h1>
            <p className="text-gray-600 mt-1">Welcome back, {user?.firstName || "Contractor"}</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Settings size={16} />
                Settings
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Auto-Accept Settings</DialogTitle>
                <DialogDescription>
                  Configure automatic booking acceptance rules
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auto-accept">Enable Auto-Accept</Label>
                  <Switch
                    id="auto-accept"
                    checked={autoSettings.autoAcceptEnabled}
                    onCheckedChange={(checked) =>
                      setAutoSettings({ ...autoSettings, autoAcceptEnabled: checked })
                    }
                  />
                </div>

                {autoSettings.autoAcceptEnabled && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="min-rating">Minimum Customer Rating</Label>
                      <Select
                        value={autoSettings.minRating.toString()}
                        onValueChange={(value) =>
                          setAutoSettings({
                            ...autoSettings,
                            minRating: parseFloat(value),
                          })
                        }
                      >
                        <SelectTrigger id="min-rating">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3.0">3.0+ Stars</SelectItem>
                          <SelectItem value="3.5">3.5+ Stars</SelectItem>
                          <SelectItem value="4.0">4.0+ Stars</SelectItem>
                          <SelectItem value="4.5">4.5+ Stars</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="max-jobs">Max Concurrent Jobs</Label>
                      <Select
                        value={autoSettings.maxConcurrentJobs.toString()}
                        onValueChange={(value) =>
                          setAutoSettings({
                            ...autoSettings,
                            maxConcurrentJobs: parseInt(value),
                          })
                        }
                      >
                        <SelectTrigger id="max-jobs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="2">2 Jobs</SelectItem>
                          <SelectItem value="3">3 Jobs</SelectItem>
                          <SelectItem value="5">5 Jobs</SelectItem>
                          <SelectItem value="10">10 Jobs</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="out-of-area">Decline Out of Area</Label>
                      <Switch
                        id="out-of-area"
                        checked={autoSettings.autoDeclineOutOfArea}
                        onCheckedChange={(checked) =>
                          setAutoSettings({
                            ...autoSettings,
                            autoDeclineOutOfArea: checked,
                          })
                        }
                      />
                    </div>

                    {autoSettings.autoDeclineOutOfArea && (
                      <div className="space-y-2">
                        <Label htmlFor="max-distance">Max Distance (km)</Label>
                        <Select
                          value={autoSettings.maxDistance.toString()}
                          onValueChange={(value) =>
                            setAutoSettings({
                              ...autoSettings,
                              maxDistance: parseInt(value),
                            })
                          }
                        >
                          <SelectTrigger id="max-distance">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="10">10 km</SelectItem>
                            <SelectItem value="25">25 km</SelectItem>
                            <SelectItem value="50">50 km</SelectItem>
                            <SelectItem value="100">100 km</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </>
                )}

                <Button
                  onClick={() => handleSaveAutoSettings(autoSettings)}
                  className="w-full"
                >
                  Save Settings
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Clock size={16} className="text-blue-500" />
                Active Jobs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {stats.activeJobs}
              </div>
              <p className="text-xs text-gray-500 mt-1">In progress</p>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <CheckCircle size={16} className="text-green-500" />
                Completed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {stats.completedJobs}
              </div>
              <p className="text-xs text-gray-500 mt-1">Total jobs</p>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Wallet size={16} className="text-purple-500" />
                Wallet Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                R{stats.walletBalance.toFixed(2)}
              </div>
              <p className="text-xs text-gray-500 mt-1">Available to withdraw</p>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <TrendingUp size={16} className="text-orange-500" />
                This Month
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                R{stats.monthlyEarnings.toFixed(2)}
              </div>
              <p className="text-xs text-gray-500 mt-1">Earnings</p>
            </CardContent>
          </Card>
        </div>

        {/* Alerts */}
        {stats.openComplaints > 0 && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              You have {stats.openComplaints} open complaint{stats.openComplaints !== 1 ? "s" : ""}.
              Please review and respond to maintain your rating.
            </AlertDescription>
          </Alert>
        )}

        {autoSettings.autoAcceptEnabled && (
          <Alert className="border-blue-200 bg-blue-50">
            <Zap className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              Auto-accept is enabled. Bookings matching your criteria will be automatically accepted.
            </AlertDescription>
          </Alert>
        )}

        {/* Tabs */}
        <Tabs defaultValue="bookings" className="w-full">
          <TabsList className="grid w-full grid-cols-6 lg:grid-cols-6">
            <TabsTrigger value="bookings" className="text-xs sm:text-sm">
              Bookings
              <Badge variant="secondary" className="ml-2">
                {stats.pendingBookings}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="jobs" className="text-xs sm:text-sm">
              Jobs
              <Badge variant="secondary" className="ml-2">
                {stats.activeJobs}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="complaints" className="text-xs sm:text-sm">
              Complaints
              {stats.openComplaints > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {stats.openComplaints}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="payments" className="text-xs sm:text-sm">
              Payments
            </TabsTrigger>
            <TabsTrigger value="wallet" className="text-xs sm:text-sm">
              Wallet
            </TabsTrigger>
            <TabsTrigger value="history" className="text-xs sm:text-sm">
              History
            </TabsTrigger>
          </TabsList>

          {/* Bookings Tab */}
          <TabsContent value="bookings" className="space-y-4">
            <div className="space-y-4">
              {loading ? (
                <Card>
                  <CardContent className="py-8 text-center text-gray-500">
                    Loading bookings...
                  </CardContent>
                </Card>
              ) : bookings.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <MessageSquare className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                    <p className="text-gray-500 font-medium">No pending bookings</p>
                    <p className="text-gray-400 text-sm">
                      Check back soon for new job requests
                    </p>
                  </CardContent>
                </Card>
              ) : (
                bookings.map((booking) => (
                  <Card key={booking.id} className="hover:shadow-md transition">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">
                            {booking.jobType}
                          </CardTitle>
                          <CardDescription>{booking.homeownerName}</CardDescription>
                        </div>
                        <Badge variant="outline">{booking.status}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="text-sm text-gray-600">
                        <p>📍 {booking.address}</p>
                        <p>📅 {new Date(booking.jobDate).toLocaleDateString()}</p>
                        {booking.estimatedAmount && (
                          <p>💰 R{booking.estimatedAmount.toFixed(2)}</p>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{booking.description}</p>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleAcceptBooking(booking.id)}
                          className="flex-1"
                          size="sm"
                        >
                          Accept
                        </Button>
                        <Button
                          onClick={() => handleDeclineBooking(booking.id)}
                          variant="outline"
                          size="sm"
                          className="flex-1"
                        >
                          Decline
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Jobs Tab */}
          <TabsContent value="jobs" className="space-y-4">
            <div className="space-y-4">
              {jobs.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Clock className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                    <p className="text-gray-500 font-medium">No active jobs</p>
                    <p className="text-gray-400 text-sm">
                      Accept bookings to get started
                    </p>
                  </CardContent>
                </Card>
              ) : (
                jobs.map((job) => (
                  <Card key={job.id} className="hover:shadow-md transition">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{job.jobType}</CardTitle>
                          <CardDescription>{job.homeownerName}</CardDescription>
                        </div>
                        <Badge
                          variant={
                            job.status === "completed"
                              ? "default"
                              : job.status === "disputed"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {job.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="text-sm text-gray-600">
                        <p>📍 {job.address}</p>
                        <p>💰 R{job.amount.toFixed(2)}</p>
                        <p>
                          🗓️ Started:{" "}
                          {new Date(job.startDate).toLocaleDateString()}
                        </p>
                        <p>
                          📌 Estimated:{" "}
                          {new Date(job.estimatedCompletionDate).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Progress</span>
                          <span className="font-semibold">{job.progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${job.progress}%` }}
                          ></div>
                        </div>
                      </div>

                      {job.status === "in_progress" && (
                        <div className="flex gap-2 mt-4">
                          <Button
                            onClick={() => handleUpdateJobStatus(job.id, "completed")}
                            className="flex-1"
                            size="sm"
                          >
                            Mark Complete
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                onClick={() => setSelectedJob(job)}
                                variant="outline"
                                size="sm"
                                className="flex-1"
                              >
                                Issues?
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Update Job Status</DialogTitle>
                              </DialogHeader>
                              <Select
                                onValueChange={(value) => {
                                  handleUpdateJobStatus(job.id, value as JobStatus);
                                }}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select new status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pending">Pending</SelectItem>
                                  <SelectItem value="in_progress">In Progress</SelectItem>
                                  <SelectItem value="completed">Completed</SelectItem>
                                  <SelectItem value="disputed">Disputed</SelectItem>
                                </SelectContent>
                              </Select>
                            </DialogContent>
                          </Dialog>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Complaints Tab */}
          <TabsContent value="complaints" className="space-y-4">
            <div className="space-y-4">
              {complaints.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <CheckCircle className="mx-auto h-12 w-12 text-green-300 mb-4" />
                    <p className="text-gray-500 font-medium">
                      No complaints
                    </p>
                    <p className="text-gray-400 text-sm">
                      Keep up the great work!
                    </p>
                  </CardContent>
                </Card>
              ) : (
                complaints.map((complaint) => (
                  <Card
                    key={complaint.id}
                    className={`hover:shadow-md transition ${
                      complaint.status === "open" ? "border-orange-200" : ""
                    }`}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">
                            {complaint.jobType}
                          </CardTitle>
                          <CardDescription>
                            {complaint.homeownerName}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={
                            complaint.status === "resolved"
                              ? "default"
                              : complaint.status === "refunded"
                                ? "secondary"
                                : "destructive"
                          }
                        >
                          {complaint.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="p-3 bg-orange-50 rounded border border-orange-200">
                        <p className="text-sm text-gray-700">
                          {complaint.description}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500">
                        Reported: {new Date(complaint.createdAt).toLocaleDateString()}
                      </p>

                      {complaint.status === "open" && (
                        <div className="flex gap-2">
                          <Button
                            onClick={() =>
                              handleResolveComplaint(
                                complaint.id,
                                "resolved",
                              )
                            }
                            variant="outline"
                            size="sm"
                            className="flex-1"
                          >
                            Resolved
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="destructive"
                                size="sm"
                                className="flex-1"
                              >
                                Issue Refund
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-sm">
                              <DialogHeader>
                                <DialogTitle>Process Refund</DialogTitle>
                                <DialogDescription>
                                  Refund the customer for this complaint
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <input
                                  type="number"
                                  placeholder="Refund amount"
                                  defaultValue={complaint.refundAmount || 0}
                                  className="w-full px-3 py-2 border rounded-md"
                                  id={`refund-${complaint.id}`}
                                />
                                <Button
                                  onClick={() => {
                                    const amount = parseFloat(
                                      (
                                        document.getElementById(
                                          `refund-${complaint.id}`,
                                        ) as HTMLInputElement
                                      )?.value || "0",
                                    );
                                    handleResolveComplaint(
                                      complaint.id,
                                      "refunded",
                                      amount,
                                    );
                                  }}
                                  className="w-full"
                                >
                                  Confirm Refund
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-4">
            <div className="space-y-4">
              {payments.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <CreditCard className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                    <p className="text-gray-500 font-medium">No payments yet</p>
                    <p className="text-gray-400 text-sm">
                      Complete jobs to earn payments
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {payments.map((payment) => (
                    <Card key={payment.id} className="hover:shadow-md transition">
                      <CardContent className="pt-6">
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <p className="font-semibold">
                              {payment.homeownerName}
                            </p>
                            <p className="text-sm text-gray-500">
                              {payment.method}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-lg">
                              R{payment.amount.toFixed(2)}
                            </p>
                            <Badge
                              variant={
                                payment.status === "completed"
                                  ? "default"
                                  : payment.status === "refunded"
                                    ? "secondary"
                                    : "outline"
                              }
                              className="text-xs"
                            >
                              {payment.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>
                            {new Date(payment.paymentDate).toLocaleDateString()}
                          </span>
                          {payment.invoice && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-fit p-0 text-xs flex items-center gap-1"
                            >
                              <Download size={12} />
                              Invoice
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Wallet Tab */}
          <TabsContent value="wallet" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="border-2 border-green-200 bg-green-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-green-900">
                    Available Balance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-4xl font-bold text-green-600">
                    R{wallet.balance.toFixed(2)}
                  </p>
                  <Button
                    onClick={() => {
                      const amount = prompt("Enter withdrawal amount:");
                      if (amount) handleRequestWithdrawal(parseFloat(amount));
                    }}
                    className="mt-4 w-full"
                  >
                    Request Withdrawal
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Earnings Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total Earned</span>
                    <span className="font-semibold">
                      R{wallet.totalEarnings.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Pending Payments</span>
                    <span className="font-semibold">
                      R{wallet.pendingPayments.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-px bg-gray-200 my-2"></div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Available Balance</span>
                    <span className="font-semibold text-green-600">
                      R{wallet.balance.toFixed(2)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Withdrawal History */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Withdrawal History</CardTitle>
              </CardHeader>
              <CardContent>
                {wallet.withdrawals.length === 0 ? (
                  <p className="text-sm text-gray-500">No withdrawals yet</p>
                ) : (
                  <div className="space-y-3">
                    {wallet.withdrawals.map((withdrawal) => (
                      <div
                        key={withdrawal.id}
                        className="flex justify-between items-center p-3 border rounded bg-gray-50"
                      >
                        <div>
                          <p className="font-medium">
                            R{withdrawal.amount.toFixed(2)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(withdrawal.date).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge
                          variant={
                            withdrawal.status === "completed"
                              ? "default"
                              : withdrawal.status === "pending"
                                ? "outline"
                                : "destructive"
                          }
                        >
                          {withdrawal.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Completed Jobs</CardTitle>
                <CardDescription>
                  Total Completed: {stats.completedJobs}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {jobs.filter((j) => j.status === "completed").length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No completed jobs yet
                  </p>
                ) : (
                  <div className="space-y-3">
                    {jobs
                      .filter((j) => j.status === "completed")
                      .map((job) => (
                        <div
                          key={job.id}
                          className="flex justify-between items-start p-3 border rounded hover:bg-gray-50 transition"
                        >
                          <div>
                            <p className="font-medium">{job.jobType}</p>
                            <p className="text-sm text-gray-500">
                              {job.homeownerName}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              R{job.amount.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-500">
                              {job.completionDate
                                ? new Date(job.completionDate).toLocaleDateString()
                                : "N/A"}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default ContractorDashboard;
