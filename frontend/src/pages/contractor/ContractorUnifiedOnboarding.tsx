import { useState, useEffect } from "react";
import { useUser, useAuth } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, AlertCircle, CheckCircle, Zap, TrendingUp } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Contractor specialization types
const CONTRACTOR_TYPES = [
  { id: "plumber", label: "Plumber" },
  { id: "electrician", label: "Electrician" },
  { id: "roofer", label: "Roofer" },
  { id: "painter", label: "Painter" },
  { id: "carpenter", label: "Carpenter" },
  { id: "hvac", label: "HVAC Technician" },
  { id: "general", label: "General Contractor" },
  { id: "masonry", label: "Masonry" },
];

interface VerificationResult {
  trustScore: number;
  certificateData: {
    type: string;
    licenseNumber: string;
    issuingBody: string;
  };
  algorithms: {
    ocrExtraction: { confidence: number };
    rapidLicenseValidation: { score: number };
    resumeComparison?: { score: number; matched: boolean };
  };
  estimate: {
    timeToVerifyMinutes: number;
    recommendation: string;
  };
}

export default function ContractorUnifiedOnboarding() {
  const { user } = useUser();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<"certificate" | "resume">("certificate");
  const [verificationStatus, setVerificationStatus] = useState<string>("pending");
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [verifyingCert, setVerifyingCert] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [lastSaveTime, setLastSaveTime] = useState<string | null>(null);
  const [profileCreated, setProfileCreated] = useState(false);
  
  const [formData, setFormData] = useState({
    fullName: user?.firstName || "",
    age: "",
    phone: "",
    email: user?.primaryEmailAddress?.emailAddress || "",
    yearsExperience: "",
    bio: "",
    specializations: [] as string[],
    bankName: "",
    accountHolder: "",
    accountNumber: "",
    branchCode: "",
  });

  const handleChange = (
    field: keyof typeof formData,
    value: string | string[]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Auto-save functionality - saves form data every 30 seconds if changed
  useEffect(() => {
    if (!autoSaveEnabled) return;

    const autoSaveTimer = setTimeout(async () => {
      try {
        await fetch("/api/contractors/profile-basic", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            name: formData.fullName,
            age: parseInt(formData.age),
            phone: formData.phone,
            email: formData.email,
            yearsExperience: parseInt(formData.yearsExperience || "0"),
            bio: formData.bio,
            specializations: formData.specializations,
            contractor_types: formData.specializations,
            bankName: formData.bankName,
            accountHolder: formData.accountHolder,
            accountNumber: formData.accountNumber,
            branchCode: formData.branchCode,
            isAutoSave: true,
          }),
        });

        setLastSaveTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      } catch (error) {
        console.error("Auto-save failed:", error);
      }
    }, 5000); // Save every 5 seconds after changes

    return () => clearTimeout(autoSaveTimer);
  }, [formData, autoSaveEnabled, userId]);

  // Certificate verification function using new rapid verification endpoint
  const verifyCertificate = async () => {
    if (!certificateFile) {
      toast({
        title: "Error",
        description: "Please upload a certificate first",
        variant: "destructive",
      });
      return;
    }

    setVerifyingCert(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append("certificate", certificateFile);
      uploadFormData.append("userId", userId || "");
      uploadFormData.append("tradeType", formData.specializations[0] || "general");
      uploadFormData.append("resumeText", resumeFile ? "provided" : "");

      const response = await fetch("/api/contractors/verify-certificate-quick", {
        method: "POST",
        body: uploadFormData,
      });

      if (response.ok) {
        const result = await response.json();
        setVerificationResult(result);

        // Show result toast
        if (result.trustScore >= 90) {
          toast({
            title: "✓ Excellent!",
            description: `Certificate verified with ${result.trustScore}% confidence. Ready for instant approval!`,
          });
        } else if (result.trustScore >= 75) {
          toast({
            title: "✓ Good",
            description: `Certificate verified with ${result.trustScore}% confidence. Quick review ready.`,
          });
        } else if (result.trustScore >= 60) {
          toast({
            title: "⚠ Acceptable",
            description: `Certificate verified with ${result.trustScore}% confidence. May need manual review.`,
          });
        } else {
          toast({
            title: "⚠ Review Needed",
            description: `Certificate score: ${result.trustScore}%. Please provide clearer image.`,
            variant: "destructive",
          });
        }
      } else {
        throw new Error("Verification failed");
      }
    } catch (error) {
      toast({
        title: "Verification Error",
        description: "Failed to verify certificate. Please try again.",
        variant: "destructive",
      });
    } finally {
      setVerifyingCert(false);
    }
  };

  const toggleSpecialization = (typeId: string) => {
    setFormData((prev) => {
      const current = prev.specializations;
      const updated = current.includes(typeId)
        ? current.filter((id) => id !== typeId)
        : [...current, typeId];
      return { ...prev, specializations: updated };
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: "certificate" | "resume") => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: "Error", description: "File must be under 10MB", variant: "destructive" });
        return;
      }
      if (type === "certificate") {
        setCertificateFile(file);
      } else {
        setResumeFile(file);
      }
    }
  };

  const uploadDocument = async (file: File, docType: "certificate" | "resume") => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("documentType", docType);
      formData.append("userId", userId || "");

      const response = await fetch("/api/contractors/upload-documents", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to upload document");
      }

      const data = await response.json();
      return data.fileUrl;
    } catch (error) {
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      let certificateUrl = "";
      let resumeUrl = "";

      // Upload documents if selected
      if (certificateFile) {
        certificateUrl = await uploadDocument(certificateFile, "certificate");
      }
      if (resumeFile) {
        resumeUrl = await uploadDocument(resumeFile, "resume");
      }

      // Save basic profile with document URLs
      const profileRes = await fetch("/api/contractors/profile-basic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          name: formData.fullName,
          age: parseInt(formData.age),
          phone: formData.phone,
          email: formData.email,
          yearsExperience: parseInt(formData.yearsExperience || "0"),
          bio: formData.bio,
          specializations: formData.specializations,
          contractor_types: formData.specializations,
          certificateUrl,
          resumeUrl,
          verificationStatus: "pending",
        }),
      });

      if (!profileRes.ok) {
        throw new Error("Failed to save profile");
      }

      // Update contractor status via API
      const statusRes = await fetch("/api/contractors/update-profile-step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          profileStep: 5,
          contractorStatus: "pending-verification",
          verificationStatus: "pending",
          documentSubmissionDate: new Date().toISOString(),
        }),
      });

      if (!statusRes.ok) {
        throw new Error("Failed to update profile status");
      }

      await user?.reload();

      toast({
        title: "Success!",
        description: "Profile submitted for verification. Status update within 12 hours.",
      });

      setTimeout(() => {
        navigate("/contractor/go-live-success");
      }, 500);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to complete profile setup";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Create profile and go to dashboard immediately
  const createProfileToDashboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      let certificateUrl = "";
      let resumeUrl = "";

      // Upload documents if selected
      if (certificateFile) {
        certificateUrl = await uploadDocument(certificateFile, "certificate");
      }
      if (resumeFile) {
        resumeUrl = await uploadDocument(resumeFile, "resume");
      }

      // Save basic profile with document URLs
      const profileRes = await fetch("/api/contractors/profile-basic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          name: formData.fullName,
          age: parseInt(formData.age),
          phone: formData.phone,
          email: formData.email,
          yearsExperience: parseInt(formData.yearsExperience || "0"),
          bio: formData.bio,
          specializations: formData.specializations,
          contractor_types: formData.specializations,
          bankName: formData.bankName,
          accountHolder: formData.accountHolder,
          accountNumber: formData.accountNumber,
          branchCode: formData.branchCode,
          certificateUrl,
          resumeUrl,
          verificationStatus: verificationResult?.trustScore && verificationResult.trustScore >= 75 ? "reviewing" : "pending",
        }),
      });

      if (!profileRes.ok) {
        throw new Error("Failed to save profile");
      }

      await user?.reload();

      toast({
        title: "✓ Profile Created!",
        description: "Your profile is ready. Redirecting to dashboard...",
      });

      // Immediately go to dashboard
      setProfileCreated(true);
      setTimeout(() => {
        navigate("/contractor-dashboard");
      }, 800);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to create profile";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-primary/10 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2">Complete Your Profile</h1>
          <p className="text-lg text-muted-foreground">
            Fill in your information to go live on Discovari AI
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Contractor Profile</CardTitle>
            <CardDescription>
              Provide your information to get started
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => handleChange("fullName", e.target.value)}
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    value={formData.age}
                    onChange={(e) => handleChange("age", e.target.value)}
                    placeholder="30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    disabled
                    placeholder={formData.email}
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="yearsExperience">Years of Experience</Label>
                <Input
                  id="yearsExperience"
                  type="number"
                  value={formData.yearsExperience}
                  onChange={(e) => handleChange("yearsExperience", e.target.value)}
                  placeholder="5"
                />
              </div>

              <div>
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => handleChange("bio", e.target.value)}
                  placeholder="Tell us about your experience and expertise"
                />
              </div>

              <div className="pt-4">
                <h3 className="font-semibold mb-3">Areas of Expertise</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CONTRACTOR_TYPES.map((type) => (
                    <div key={type.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={type.id}
                        checked={formData.specializations.includes(type.id)}
                        onCheckedChange={() => toggleSpecialization(type.id)}
                      />
                      <label
                        htmlFor={type.id}
                        className="text-sm font-medium cursor-pointer"
                      >
                        {type.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4">
                <h3 className="font-semibold mb-2">Banking Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bankName">Bank Name</Label>
                    <Input
                      id="bankName"
                      value={formData.bankName}
                      onChange={(e) => handleChange("bankName", e.target.value)}
                      placeholder="ABC Bank"
                    />
                  </div>
                  <div>
                    <Label htmlFor="accountHolder">Account Holder</Label>
                    <Input
                      id="accountHolder"
                      value={formData.accountHolder}
                      onChange={(e) =>
                        handleChange("accountHolder", e.target.value)
                      }
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <Label htmlFor="accountNumber">Account Number</Label>
                    <Input
                      id="accountNumber"
                      value={formData.accountNumber}
                      onChange={(e) =>
                        handleChange("accountNumber", e.target.value)
                      }
                      placeholder="123456789"
                    />
                  </div>
                  <div>
                    <Label htmlFor="branchCode">Branch Code</Label>
                    <Input
                      id="branchCode"
                      value={formData.branchCode}
                      onChange={(e) => handleChange("branchCode", e.target.value)}
                      placeholder="001"
                    />
                  </div>
                </div>
              </div>

              {/* Document Upload Section */}
              <div className="pt-6 border-t">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  Document Verification (Required)
                </h3>
                
                <Alert className="mb-4 bg-blue-50 border-blue-200">
                  <AlertDescription className="text-blue-800 text-sm">
                    Upload ONE of the following: Professional Certificate, Resume/CV, or Professional Referrals.
                    Your documents will be verified within <strong>12 hours</strong> for go-live.
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  {/* Certificate Upload */}
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <Label className="flex items-center gap-2 mb-3 font-semibold">
                      <Upload className="h-4 w-4" />
                      Professional Certificate/License
                    </Label>
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileSelect(e, "certificate")}
                        className="flex-1 text-sm"
                      />
                      {certificateFile && (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      )}
                    </div>
                    {certificateFile && (
                      <p className="text-xs text-gray-600 mt-2">
                        Selected: {certificateFile.name}
                      </p>
                    )}
                  </div>

                  {/* Resume Upload */}
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <Label className="flex items-center gap-2 mb-3 font-semibold">
                      <Upload className="h-4 w-4" />
                      Resume / CV
                    </Label>
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc"
                        onChange={(e) => handleFileSelect(e, "resume")}
                        className="flex-1 text-sm"
                      />
                      {resumeFile && (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      )}
                    </div>
                    {resumeFile && (
                      <p className="text-xs text-gray-600 mt-2">
                        Selected: {resumeFile.name}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-gray-500 mt-3">
                    💡 Tip: Upload a professional certificate or detailed resume to speed up verification.
                  </p>
                </div>
              </div>

              {/* Verification Results */}
              {verificationResult && (
                <div className="pt-4 border-t">
                  <div className={`p-4 rounded-lg ${
                    verificationResult.trustScore >= 90
                      ? "bg-green-50 border border-green-200"
                      : verificationResult.trustScore >= 75
                      ? "bg-blue-50 border border-blue-200"
                      : verificationResult.trustScore >= 60
                      ? "bg-yellow-50 border border-yellow-200"
                      : "bg-red-50 border border-red-200"
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <TrendingUp className="h-5 w-5" />
                      <h3 className="font-semibold">Verification Results</h3>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span>Trust Score:</span>
                        <span className="font-bold text-lg">{verificationResult.trustScore}%</span>
                      </div>

                      {verificationResult.certificateData && (
                        <>
                          <div className="flex items-center justify-between text-xs">
                            <span>Certificate Type:</span>
                            <span>{verificationResult.certificateData.type}</span>
                          </div>
                          {verificationResult.certificateData.licenseNumber && (
                            <div className="flex items-center justify-between text-xs">
                              <span>License #:</span>
                              <span>{verificationResult.certificateData.licenseNumber}</span>
                            </div>
                          )}
                        </>
                      )}

                      <div className="flex items-center justify-between text-xs">
                        <span>Verification Time:</span>
                        <span>~{verificationResult.estimate.timeToVerifyMinutes} minute(s)</span>
                      </div>

                      <p className="text-xs mt-3 p-2 bg-white/50 rounded">
                        {verificationResult.estimate.recommendation}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Auto-save Status */}
              {lastSaveTime && (
                <div className="pt-2 text-xs text-gray-500 text-right">
                  ✓ Auto-saved at {lastSaveTime}
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3 pt-4">
                {/* Verify Certificate Button */}
                {certificateFile && !verificationResult && (
                  <Button
                    onClick={verifyCertificate}
                    disabled={verifyingCert}
                    variant="outline"
                    className="w-full"
                  >
                    {verifyingCert ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <Zap className="mr-2 h-4 w-4" />
                        Verify Certificate Now (Instant)
                      </>
                    )}
                  </Button>
                )}

                {/* Create Profile Button - Goes to Dashboard Immediately */}
                <Button
                  onClick={createProfileToDashboard}
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={isLoading || profileCreated}
                >
                  {isLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {isLoading ? "Creating Profile..." : "✓ Create Profile & Go to Dashboard"}
                </Button>

                {/* Submit & Go Live Button - Original Flow */}
                <Button
                  type="submit"
                  disabled={isLoading}
                  variant="outline"
                  className="w-full"
                >
                  {isLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {isLoading ? "Submitting..." : "Submit for Verification"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
