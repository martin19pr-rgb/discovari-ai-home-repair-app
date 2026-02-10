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
import { Loader2 } from "lucide-react";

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

export default function ContractorUnifiedOnboarding() {
  const { user } = useUser();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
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

  const toggleSpecialization = (typeId: string) => {
    setFormData((prev) => {
      const current = prev.specializations;
      const updated = current.includes(typeId)
        ? current.filter((id) => id !== typeId)
        : [...current, typeId];
      return { ...prev, specializations: updated };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Save basic profile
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
          contractorStatus: "active",
          goLiveDate: new Date().toISOString(),
        }),
      });

      if (!statusRes.ok) {
        throw new Error("Failed to update profile status");
      }

      await user?.reload();

      toast({
        title: "Success!",
        description: "Profile complete - You're now live!",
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

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isLoading ? "Submitting..." : "Submit & Go Live"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
