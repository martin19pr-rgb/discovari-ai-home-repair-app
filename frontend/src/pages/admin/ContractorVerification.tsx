import { useEffect, useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  CheckCircle,
  XCircle,
  FileText,
  User,
  Clock,
  Eye,
  Download,
} from "lucide-react";

interface ContractorVerification {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  verificationStatus: "pending" | "reviewing" | "approved" | "rejected";
  documentSubmissionDate: string;
  goLiveDate: string | null;
  certificateUrl: string | null;
  certificateFileName: string | null;
  resumeUrl: string | null;
  resumeFileName: string | null;
  verificationNotes: string | null;
}

export default function ContractorVerification() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [contractors, setContractors] = useState<ContractorVerification[]>([]);
  const [filteredContractors, setFilteredContractors] = useState<ContractorVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedContractor, setSelectedContractor] = useState<ContractorVerification | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  // Check if user is admin
  useEffect(() => {
    const userRole = (user?.unsafeMetadata?.role as string) || 'homeowner';
    if (userRole !== "admin") {
      navigate("/");
    }
  }, [user, navigate]);

  // Fetch pending contractors
  useEffect(() => {
    const fetchContractors = async () => {
      try {
        const response = await fetch("/api/contractors/pending-verification", {
          headers: {
            Authorization: `Bearer ${await user?.getIdToken()}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setContractors(data);
          setFilteredContractors(data);
        }
      } catch (error) {
        console.error("Failed to fetch contractors:", error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchContractors();
    }
  }, [user?.id]);

  // Filter contractors based on status and search
  useEffect(() => {
    let filtered = contractors;

    if (selectedStatus !== "all") {
      filtered = filtered.filter((c) => c.verificationStatus === selectedStatus);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredContractors(filtered);
  }, [selectedStatus, searchTerm, contractors]);

  const handleApprove = async () => {
    if (!selectedContractor) return;

    setReviewingId(selectedContractor.id);
    try {
      const response = await fetch("/api/contractors/approve-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${await user?.getIdToken()}`,
        },
        body: JSON.stringify({
          contractorId: selectedContractor.userId,
          notes: approvalNotes || "Approved",
        }),
      });

      if (response.ok) {
        // Update local state
        const updated = contractors.map((c) =>
          c.userId === selectedContractor.userId
            ? { ...c, verificationStatus: "approved" }
            : c
        );
        setContractors(updated);
        setShowDetailsModal(false);
        setSelectedContractor(null);
        setApprovalNotes("");
        alert("Contractor approved!");
      }
    } catch (error) {
      console.error("Failed to approve contractor:", error);
      alert("Failed to approve contractor");
    } finally {
      setReviewingId(null);
    }
  };

  const handleReject = async () => {
    if (!selectedContractor || !rejectionReason) {
      alert("Please provide a rejection reason");
      return;
    }

    setReviewingId(selectedContractor.id);
    try {
      const response = await fetch("/api/contractors/reject-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${await user?.getIdToken()}`,
        },
        body: JSON.stringify({
          contractorId: selectedContractor.userId,
          reason: rejectionReason,
          notes: rejectionNotes,
        }),
      });

      if (response.ok) {
        // Update local state
        const updated = contractors.map((c) =>
          c.userId === selectedContractor.userId
            ? { ...c, verificationStatus: "rejected" }
            : c
        );
        setContractors(updated);
        setShowDetailsModal(false);
        setSelectedContractor(null);
        setRejectionNotes("");
        setRejectionReason("");
        alert("Contractor rejected!");
      }
    } catch (error) {
      console.error("Failed to reject contractor:", error);
      alert("Failed to reject contractor");
    } finally {
      setReviewingId(null);
    }
  };

  const handleMarkReviewing = async (contractorId: string) => {
    try {
      const response = await fetch("/api/contractors/mark-reviewing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${await user?.getIdToken()}`,
        },
        body: JSON.stringify({ contractorId }),
      });

      if (response.ok) {
        // Update local state
        const updated = contractors.map((c) =>
          c.userId === contractorId
            ? { ...c, verificationStatus: "reviewing" }
            : c
        );
        setContractors(updated);
      }
    } catch (error) {
      console.error("Failed to mark as reviewing:", error);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { bg: string; text: string; icon: JSX.Element }> = {
      pending: {
        bg: "bg-amber-100",
        text: "text-amber-800",
        icon: <Clock className="h-4 w-4" />,
      },
      reviewing: {
        bg: "bg-blue-100",
        text: "text-blue-800",
        icon: <Eye className="h-4 w-4" />,
      },
      approved: {
        bg: "bg-green-100",
        text: "text-green-800",
        icon: <CheckCircle className="h-4 w-4" />,
      },
      rejected: {
        bg: "bg-red-100",
        text: "text-red-800",
        icon: <XCircle className="h-4 w-4" />,
      },
    };

    const badge = badges[status] || badges.pending;
    return (
      <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full ${badge.bg} ${badge.text} text-sm font-semibold`}>
        {badge.icon}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Card>
            <CardHeader>
              <CardDescription>Loading contractors...</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Contractor Verification</h1>
          <p className="text-gray-600">Review and approve contractor documents</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-amber-600">
                  {contractors.filter((c) => c.verificationStatus === "pending").length}
                </div>
                <p className="text-sm text-gray-600">Pending</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">
                  {contractors.filter((c) => c.verificationStatus === "reviewing").length}
                </div>
                <p className="text-sm text-gray-600">Reviewing</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">
                  {contractors.filter((c) => c.verificationStatus === "approved").length}
                </div>
                <p className="text-sm text-gray-600">Approved</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-red-600">
                  {contractors.filter((c) => c.verificationStatus === "rejected").length}
                </div>
                <p className="text-sm text-gray-600">Rejected</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="search">Search by Name or Email</Label>
                <Input
                  id="search"
                  placeholder="John Doe or john@example.com"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="reviewing">Reviewing</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contractors List */}
        <Card>
          <CardHeader>
            <CardTitle>Contractors ({filteredContractors.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredContractors.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No contractors found</p>
            ) : (
              <div className="space-y-3">
                {filteredContractors.map((contractor) => (
                  <div
                    key={contractor.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                          <User className="h-6 w-6 text-gray-600" />
                        </div>
                        <div>
                          <p className="font-semibold">{contractor.name}</p>
                          <p className="text-sm text-gray-600">{contractor.email}</p>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                        <Clock className="h-3 w-3" />
                        Submitted: {new Date(contractor.documentSubmissionDate).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {getStatusBadge(contractor.verificationStatus)}
                      
                      {contractor.verificationStatus === "pending" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleMarkReviewing(contractor.userId)}
                          >
                            Review
                          </Button>
                        </>
                      )}

                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedContractor(contractor);
                          setShowDetailsModal(true);
                        }}
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Details Modal */}
      {showDetailsModal && selectedContractor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <CardHeader className="sticky top-0 bg-white border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{selectedContractor.name}</CardTitle>
                  <CardDescription>{selectedContractor.email}</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowDetailsModal(false);
                    setSelectedContractor(null);
                    setApprovalNotes("");
                    setRejectionNotes("");
                    setRejectionReason("");
                  }}
                >
                  ✕
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-6">
              {/* Contact Info */}
              <div>
                <h3 className="font-semibold mb-2">Contact Information</h3>
                <div className="space-y-1 text-sm">
                  <p>
                    <strong>Email:</strong> {selectedContractor.email}
                  </p>
                  <p>
                    <strong>Phone:</strong> {selectedContractor.phone}
                  </p>
                  <p>
                    <strong>Status:</strong> {getStatusBadge(selectedContractor.verificationStatus)}
                  </p>
                </div>
              </div>

              {/* Documents */}
              <div>
                <h3 className="font-semibold mb-3">Uploaded Documents</h3>
                <div className="space-y-2">
                  {selectedContractor.certificateUrl && (
                    <div className="flex items-center justify-between p-3 border rounded-lg bg-blue-50">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <div>
                          <p className="font-medium text-sm">
                            {selectedContractor.certificateFileName || "Certificate/License"}
                          </p>
                          <p className="text-xs text-gray-500">Professional Certificate</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(selectedContractor.certificateUrl, "_blank")}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <a
                          href={selectedContractor.certificateUrl}
                          download
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button size="sm" variant="outline">
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                        </a>
                      </div>
                    </div>
                  )}

                  {selectedContractor.resumeUrl && (
                    <div className="flex items-center justify-between p-3 border rounded-lg bg-green-50">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-green-600" />
                        <div>
                          <p className="font-medium text-sm">
                            {selectedContractor.resumeFileName || "Resume/CV"}
                          </p>
                          <p className="text-xs text-gray-500">Resume or CV</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(selectedContractor.resumeUrl, "_blank")}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <a
                          href={selectedContractor.resumeUrl}
                          download
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button size="sm" variant="outline">
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Previous Notes */}
              {selectedContractor.verificationNotes && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-semibold text-sm mb-1">Previous Notes:</p>
                    <p className="text-sm">{selectedContractor.verificationNotes}</p>
                  </AlertDescription>
                </Alert>
              )}

              {/* Action Section */}
              {selectedContractor.verificationStatus !== "approved" &&
                selectedContractor.verificationStatus !== "rejected" && (
                  <div className="space-y-4 border-t pt-6">
                    {/* Approve Section */}
                    <div>
                      <h3 className="font-semibold mb-2">Approve Contractor</h3>
                      <div className="space-y-2">
                        <div>
                          <Label htmlFor="approval-notes">Approval Notes (Optional)</Label>
                          <Input
                            id="approval-notes"
                            placeholder="e.g., All documents verified successfully"
                            value={approvalNotes}
                            onChange={(e) => setApprovalNotes(e.target.value)}
                          />
                        </div>
                        <Button
                          onClick={handleApprove}
                          className="w-full bg-green-600 hover:bg-green-700"
                          disabled={reviewingId !== null}
                        >
                          {reviewingId === selectedContractor.id ? "Processing..." : "✓ Approve"}
                        </Button>
                      </div>
                    </div>

                    {/* Reject Section */}
                    <div className="border-t pt-4">
                      <h3 className="font-semibold mb-2">Reject Contractor</h3>
                      <div className="space-y-2">
                        <div>
                          <Label htmlFor="rejection-reason">Reason for Rejection *</Label>
                          <Select value={rejectionReason} onValueChange={setRejectionReason}>
                            <SelectTrigger id="rejection-reason">
                              <SelectValue placeholder="Select a reason" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="incomplete_documents">Incomplete Documents</SelectItem>
                              <SelectItem value="invalid_credentials">Invalid Credentials</SelectItem>
                              <SelectItem value="poor_quality">Poor Document Quality</SelectItem>
                              <SelectItem value="mismatched_info">Mismatched Information</SelectItem>
                              <SelectItem value="expired_cert">Expired Certificate</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="rejection-notes">Additional Notes</Label>
                          <Input
                            id="rejection-notes"
                            placeholder="Specific instructions for resubmission..."
                            value={rejectionNotes}
                            onChange={(e) => setRejectionNotes(e.target.value)}
                          />
                        </div>
                        <Button
                          onClick={handleReject}
                          className="w-full bg-red-600 hover:bg-red-700"
                          disabled={!rejectionReason || reviewingId !== null}
                        >
                          {reviewingId === selectedContractor.id ? "Processing..." : "✕ Reject"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

              {(selectedContractor.verificationStatus === "approved" ||
                selectedContractor.verificationStatus === "rejected") && (
                <Alert className="bg-blue-50 border-blue-200">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    This contractor has already been {selectedContractor.verificationStatus}.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
