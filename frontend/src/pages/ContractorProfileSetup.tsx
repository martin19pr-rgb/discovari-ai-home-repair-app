import { useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { Upload, FileText, Check } from "lucide-react";

type SetupStep = "basic" | "qualifications" | "type" | "headshot" | "banking";

interface ProfileData {
  name: string;
  age: string;
  phone: string;
  types: string[];
  bankName: string;
  accountNumber: string;
  branchCode: string;
}

const contractorTypes = [
  { id: "plumber", label: "Plumber" },
  { id: "electrician", label: "Electrician" },
  { id: "roofer", label: "Roofer" },
  { id: "painter", label: "Painter" },
  { id: "carpenter", label: "Carpenter" },
  { id: "general", label: "General Repair" },
];

function ContractorProfileSetup() {
  const { userId } = useAuth();
  const { user } = useUser();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [currentStep, setCurrentStep] = useState<SetupStep>("basic");
  const [isLoading, setIsLoading] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData>({
    name: user?.firstName || "",
    age: "",
    phone: "",
    types: [],
    bankName: "",
    accountNumber: "",
    branchCode: "",
  });
  const [files, setFiles] = useState<FileList | null>(null);
  const [headshotFile, setHeadshotFile] = useState<File | null>(null);

  const steps: SetupStep[] = [
    "basic",
    "qualifications",
    "type",
    "headshot",
    "banking",
  ];
  const currentStepIndex = steps.indexOf(currentStep);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  const handleInputChange = (field: keyof ProfileData, value: string) => {
    setProfileData((prev) => ({ ...prev, [field]: value }));
  };

  const handleTypeToggle = (typeId: string) => {
    setProfileData((prev) => ({
      ...prev,
      types: prev.types.includes(typeId)
        ? prev.types.filter((t) => t !== typeId)
        : [...prev.types, typeId],
    }));
  };

  const validateStep = (): boolean => {
    switch (currentStep) {
      case "basic": {
        if (!profileData.name || !profileData.age || !profileData.phone) {
          toast({ title: "Error", description: "Please fill in all fields" });
          return false;
        }
        const age = parseInt(profileData.age);
        if (isNaN(age) || age < 18) {
          toast({ title: "Error", description: "Age must be 18 or older" });
          return false;
        }
        return true;
      }

      case "qualifications": {
        if (!files || files.length === 0) {
          toast({
            title: "Error",
            description: "Please upload qualification documents",
          });
          return false;
        }
        return true;
      }

      case "type": {
        if (profileData.types.length === 0) {
          toast({
            title: "Error",
            description: "Please select at least one contractor type",
          });
          return false;
        }
        return true;
      }

      case "headshot": {
        if (!headshotFile) {
          toast({ title: "Error", description: "Please upload a headshot" });
          return false;
        }
        return true;
      }

      case "banking": {
        if (
          !profileData.bankName ||
          !profileData.accountNumber ||
          !profileData.branchCode
        ) {
          toast({
            title: "Error",
            description: "Please fill in all banking details",
          });
          return false;
        }
        return true;
      }

      default:
        return true;
    }
  };

  const handleNext = async () => {
    if (!validateStep()) return;

    setIsLoading(true);
    try {
      switch (currentStep) {
        case "basic":
          await submitBasicProfile();
          break;
        case "qualifications":
          await submitQualifications();
          break;
        case "type":
          await submitType();
          break;
        case "headshot":
          await submitHeadshot();
          break;
        case "banking":
          await submitBanking();
          return;
      }

      // Move to next step
      const nextStepIndex = currentStepIndex + 1;
      if (nextStepIndex < steps.length) {
        setCurrentStep(steps[nextStepIndex]);
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to save profile";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const submitBasicProfile = async () => {
    const response = await fetch("/api/contractors/profile-basic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        name: profileData.name,
        age: profileData.age,
        phone: profileData.phone,
        email: user?.primaryEmailAddress?.emailAddress ?? "",
      }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to save basic profile");
    }

    toast({ title: "Success", description: "Basic profile saved" });
  };

  const submitQualifications = async () => {
    if (!files) return;

    const formData = new FormData();
    formData.append("userId", userId || "");
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }

    const response = await fetch("/api/contractors/vet-qualifications", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(
        data.reason || data.error || "Failed to verify qualifications",
      );
    }

    toast({
      title: "Success",
      description: "Qualifications verified successfully",
    });
  };

  const submitType = async () => {
    const response = await fetch("/api/contractors/set-type", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        types: profileData.types,
      }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to set contractor type");
    }

    toast({ title: "Success", description: "Contractor type set" });
  };

  const submitHeadshot = async () => {
    if (!headshotFile) return;

    const formData = new FormData();
    formData.append("userId", userId || "");
    formData.append("file", headshotFile);

    const response = await fetch("/api/contractors/set-headshot", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to upload headshot");
    }

    toast({ title: "Success", description: "Headshot uploaded" });
  };

  const submitBanking = async () => {
    const response = await fetch("/api/contractors/set-banking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        bankName: profileData.bankName,
        accountNumber: profileData.accountNumber,
        branchCode: profileData.branchCode,
      }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to save banking details");
    }

    toast({
      title: "Success",
      description: "Profile complete - you're live!",
    });

    // Redirect to dashboard
    setTimeout(() => {
      navigate("/contractor-dashboard");
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Complete Your Profile
          </h1>
          <p className="text-gray-600 mt-2">
            Step {currentStepIndex + 1} of {steps.length}:{" "}
            {currentStep === "basic"
              ? "Basic Information"
              : currentStep === "qualifications"
                ? "Upload Qualifications"
                : currentStep === "type"
                  ? "Choose Your Specialty"
                  : currentStep === "headshot"
                    ? "Upload Headshot"
                    : "Banking Details"}
          </p>
        </div>

        {/* Progress Bar */}
        <Progress value={progress} className="mb-8 h-2" />

        {/* Content Card */}
        <Card>
          <CardHeader>
            <CardTitle>
              {currentStep === "basic"
                ? "Basic Information"
                : currentStep === "qualifications"
                  ? "Upload Qualifications"
                  : currentStep === "type"
                    ? "Choose Your Specialty"
                    : currentStep === "headshot"
                      ? "Upload Headshot"
                      : "Banking Details"}
            </CardTitle>
            <CardDescription>
              {currentStep === "basic"
                ? "Tell us about yourself"
                : currentStep === "qualifications"
                  ? "Upload your certifications and references"
                  : currentStep === "type"
                    ? "Select your contractor specialties"
                    : currentStep === "headshot"
                      ? "Upload a professional headshot"
                      : "Provide your banking information for payments"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Step: Basic Information */}
            {currentStep === "basic" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    placeholder="Your name"
                    value={profileData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    placeholder="18"
                    min="18"
                    value={profileData.age}
                    onChange={(e) => handleInputChange("age", e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+27 ..."
                    value={profileData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    disabled={isLoading}
                  />
                </div>
              </div>
            )}

            {/* Step: Qualifications */}
            {currentStep === "qualifications" && (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <FileText size={48} className="mx-auto text-gray-400 mb-4" />
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setFiles(e.target.files)}
                      disabled={isLoading}
                      className="hidden"
                    />
                    <div className="text-gray-700 font-medium">
                      Click to upload
                    </div>
                    <div className="text-sm text-gray-500">
                      PDF, JPG, or PNG (up to 5 files)
                    </div>
                  </label>
                </div>

                {files && files.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Selected files:</p>
                    {Array.from(files).map((file, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 text-sm text-gray-600"
                      >
                        <Check size={16} className="text-green-600" />
                        {file.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step: Contractor Type */}
            {currentStep === "type" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {contractorTypes.map((type) => (
                    <div key={type.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={type.id}
                        checked={profileData.types.includes(type.id)}
                        onCheckedChange={() => handleTypeToggle(type.id)}
                        disabled={isLoading}
                      />
                      <label
                        htmlFor={type.id}
                        className="text-sm cursor-pointer"
                      >
                        {type.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step: Headshot */}
            {currentStep === "headshot" && (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <Upload size={48} className="mx-auto text-gray-400 mb-4" />
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setHeadshotFile(e.target.files?.[0] || null)
                      }
                      disabled={isLoading}
                      className="hidden"
                    />
                    <div className="text-gray-700 font-medium">
                      Click to upload
                    </div>
                    <div className="text-sm text-gray-500">
                      JPG, PNG, or WebP (max 2MB)
                    </div>
                  </label>
                </div>

                {headshotFile && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Check size={16} className="text-green-600" />
                    {headshotFile.name}
                  </div>
                )}
              </div>
            )}

            {/* Step: Banking */}
            {currentStep === "banking" && (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700">
                  💡 Your banking details are encrypted and only used for
                  payment processing.
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input
                    id="bankName"
                    placeholder="e.g., Capitec Bank"
                    value={profileData.bankName}
                    onChange={(e) =>
                      handleInputChange("bankName", e.target.value)
                    }
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="accountNumber">Account Number</Label>
                  <Input
                    id="accountNumber"
                    placeholder="Your account number"
                    value={profileData.accountNumber}
                    onChange={(e) =>
                      handleInputChange("accountNumber", e.target.value)
                    }
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="branchCode">Branch Code</Label>
                  <Input
                    id="branchCode"
                    placeholder="e.g., 430040"
                    value={profileData.branchCode}
                    onChange={(e) =>
                      handleInputChange("branchCode", e.target.value)
                    }
                    disabled={isLoading}
                  />
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4 pt-6">
              {currentStepIndex > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(steps[currentStepIndex - 1])}
                  disabled={isLoading}
                >
                  Back
                </Button>
              )}

              {currentStep === "banking" ? (
                <Button
                  className="flex-1"
                  onClick={handleNext}
                  disabled={isLoading}
                >
                  {isLoading ? "Completing..." : "Complete & Go Live"}
                </Button>
              ) : (
                <Button
                  className="flex-1"
                  onClick={handleNext}
                  disabled={isLoading}
                >
                  {isLoading ? "Saving..." : "Next"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Footer Info */}
        <div className="mt-8 text-center text-sm text-gray-600">
          <p>
            By completing this setup, you agree to our Terms of Service and will
            receive bookings from homeowners in your area.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ContractorProfileSetup;
