import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Upload, X, Camera, Mic, MessageSquare } from "lucide-react";
import CameraScanner from "@/components/CameraScanner";
import { apiService } from "@/services/apiService";
import { PricingEngine } from "@/services/pricingEngine";
import { useWorkflow } from "@/contexts/WorkflowContext";

type DamageCategory =
  | "Plumbing"
  | "Electrical"
  | "Roofing"
  | "HVAC"
  | "Structural"
  | "Appliance"
  | "Painting"
  | "Security"
  | "General"
  | "Landscaping";

type PlumbingType = "Indoor Plumbing" | "Outdoor Plumbing";

export default function ReportDamage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { updateWorkflow } = useWorkflow();

  const [step, setStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);

  // Form state
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [category, setCategory] = useState<DamageCategory>("Plumbing");
  const [plumbingType, setPlumbingType] =
    useState<PlumbingType>("Indoor Plumbing");
  const [urgency, setUrgency] = useState<string>("medium");
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newImages = Array.from(files);

    if (images.length + newImages.length > 5) {
      toast({
        title: "Maximum images exceeded",
        description: "You can upload up to 5 images.",
        variant: "destructive",
      });
      return;
    }

    const newPreviewUrls = newImages.map((file) => URL.createObjectURL(file));
    setImages((prev) => [...prev, ...newImages]);
    setPreviewUrls((prev) => [...prev, ...newPreviewUrls]);
  };

  const handleCameraCapture = (blob: Blob, dataUrl: string) => {
    // Convert blob to File
    const file = new File([blob], `camera-${Date.now()}.jpg`, {
      type: "image/jpeg",
    });

    if (images.length >= 5) {
      toast({
        title: "Maximum images reached",
        description: "You can upload up to 5 images.",
        variant: "destructive",
      });
      return;
    }

    setImages((prev) => [...prev, file]);
    setPreviewUrls((prev) => [...prev, dataUrl]);
    setShowCamera(false);
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    const newPreviewUrls = [...previewUrls];

    URL.revokeObjectURL(newPreviewUrls[index]);

    newImages.splice(index, 1);
    newPreviewUrls.splice(index, 1);

    setImages(newImages);
    setPreviewUrls(newPreviewUrls);
  };

  const handleVoiceTranscript = (text: string) => {
    // If description is empty, use voice input
    if (!description.trim()) {
      setDescription(text);
    } else {
      // Append to existing description
      setDescription((prev) => prev + " " + text);
    }
  };

  const handleVoiceCommand = (command: string, transcript: string) => {
    switch (command) {
      case "schedule":
        toast({
          title: "Voice Command",
          description:
            "Scheduling functionality will be available after diagnosis.",
        });
        break;
      default:
        // Use transcript for description
        handleVoiceTranscript(transcript);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (step === 1) {
      if (!title.trim() || !description.trim()) {
        setError("Please fill in all required fields");
        return;
      }

      setStep(2);
      return;
    }

    // Step 2: Submit the form
    if (step === 2) {
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to report damage.",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      setIsSubmitting(true);

      try {
        // Create damage report
        const report = await apiService.createDamageReport(
          {
            user_id: user.id,
            title,
            description,
            category,
            urgency,
          },
          images,
        );

        // Diagnose damage
        const imageUrls = previewUrls; // In production, these would be uploaded URLs
        const diagnosis = await apiService.diagnoseDamage(
          report.id!,
          description,
          imageUrls,
          category,
        );

        toast({
          title: "Damage reported successfully!",
          description: "Our AI has analyzed your report.",
        });

        // Update workflow state
        updateWorkflow({
          hasReportedDamage: true,
          currentReportId: report.id!,
          hasDiagnosis: true,
          diagnosisId: diagnosis.id,
          diagnosisCategory: category,
          diagnosisSeverity: diagnosis.severity,
        });

        // Navigate to diagnosis page with smooth transition
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => {
          navigate(`/app/damage/diagnosis/${diagnosis.id}`, {
            state: {
              report,
              diagnosis,
            },
            replace: false,
          });
        }, 500);
      } catch (err: unknown) {
        console.error("Error submitting damage report:", err);
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to submit damage report. Please try again.";
        setError(errorMessage);
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Report Home Damage</h1>
        <p className="text-muted-foreground">
          {step === 1
            ? "Tell us about the damage to your home. Use voice or type your description."
            : "Upload photos or use camera to capture the damage"}
        </p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          {[1, 2].map((stepNumber) => (
            <div key={stepNumber} className="flex flex-col items-center flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  step >= stepNumber
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {stepNumber}
              </div>
              <span className="text-xs mt-2 text-center">
                {stepNumber === 1 ? "Describe Issue" : "Add Photos"}
              </span>
            </div>
          ))}
          <div className="flex-1 h-1 bg-muted mx-4 max-w-md relative overflow-hidden">
            <div
              className={`h-full bg-primary transition-all duration-300 ${
                step === 1 ? "w-0" : "w-full"
              }`}
            />
          </div>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 1 ? (
          <div className="space-y-6">
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="E.g., Leaking pipe in the kitchen"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1"
                required
              />
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                value={category}
                onValueChange={(value: DamageCategory) => setCategory(value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Plumbing">Plumbing</SelectItem>
                  <SelectItem value="Electrical">Electrical</SelectItem>
                  <SelectItem value="Roofing">Roofing</SelectItem>
                  <SelectItem value="HVAC">HVAC</SelectItem>
                  <SelectItem value="Structural">Structural</SelectItem>
                  <SelectItem value="Appliance">Appliance</SelectItem>
                  <SelectItem value="Painting">Painting</SelectItem>
                  <SelectItem value="Security">Security</SelectItem>
                  <SelectItem value="General">General Repairs</SelectItem>
                  <SelectItem value="Landscaping">Landscaping</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {category === "Plumbing" && (
              <div>
                <Label htmlFor="plumbingType">Plumbing Type *</Label>
                <Select
                  value={plumbingType}
                  onValueChange={(value: PlumbingType) =>
                    setPlumbingType(value)
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select plumbing type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Indoor Plumbing">
                      Indoor Plumbing
                    </SelectItem>
                    <SelectItem value="Outdoor Plumbing">
                      Outdoor Plumbing
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-1 text-sm text-muted-foreground">
                  Indoor: Kitchen, bathroom, indoor pipes. Outdoor: Garden,
                  exterior lines, outdoor taps.
                </p>
              </div>
            )}

            <div>
              <Label htmlFor="urgency">How urgent is this repair? *</Label>
              <Select
                value={urgency}
                onValueChange={(value: string) => setUrgency(value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select urgency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="emergency">
                    Emergency (needs immediate attention)
                  </SelectItem>
                  <SelectItem value="high">High (within 24 hours)</SelectItem>
                  <SelectItem value="medium">
                    Medium (within a few days)
                  </SelectItem>
                  <SelectItem value="low">Low (planning ahead)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the damage in detail. When did you first notice it? Have there been any changes over time? You can also use voice input above."
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1"
                required
              />
              <p className="mt-1 text-sm text-muted-foreground">
                The more details you provide, the better we can assist you. Use
                voice input for quick descriptions.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCamera(true)}
                className="h-24 flex flex-col gap-2"
              >
                <Camera className="h-6 w-6" />
                <span>Use Camera</span>
              </Button>

              <label
                htmlFor="file-upload"
                className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:bg-muted/50 transition-colors"
              >
                <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                <span className="text-sm font-medium">Upload Files</span>
                <input
                  id="file-upload"
                  name="file-upload"
                  type="file"
                  className="sr-only"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                />
              </label>
            </div>

            {previewUrls.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-2">
                  Selected Photos ({previewUrls.length}/5)
                </h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {previewUrls.map((url, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={url}
                        alt={`Preview ${index + 1}`}
                        className="h-32 w-full object-cover rounded-lg border"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90 transition-colors"
                        aria-label={`Remove image ${index + 1}`}
                        title="Remove image"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-muted/50 p-4 rounded-lg">
              <h3 className="text-sm font-medium mb-2">Photo Tips</h3>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>Take photos from multiple angles</li>
                <li>Include close-ups of damaged areas</li>
                <li>Ensure good lighting</li>
                <li>Show the surrounding area for context</li>
              </ul>
            </div>
          </div>
        )}

        <div className="flex justify-between pt-4">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(step - 1)}
              disabled={isSubmitting}
            >
              Back
            </Button>
          ) : (
            <div></div>
          )}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <span className="flex items-center">
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                {step === 2 ? "Analyzing..." : "Continue"}
              </span>
            ) : (
              <span>{step === 2 ? "Submit Report" : "Continue"}</span>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/messages")}
            className="flex items-center gap-2"
          >
            <MessageSquare className="h-4 w-4" />
            Chat with Support
          </Button>
        </div>
      </form>

      {/* Camera Scanner Modal */}
      <CameraScanner
        isOpen={showCamera}
        onClose={() => setShowCamera(false)}
        onCapture={handleCameraCapture}
        maxImages={5}
        existingImages={images.length}
      />
    </div>
  );
}
