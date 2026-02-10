import { useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft, Loader2, Mic, Send } from "lucide-react";
import { Link } from "react-router-dom";
import CameraComponent from "@/components/CameraComponent";
import VoiceAssistant from "@/components/VoiceAssistant";
import homeownerApi from "@/api/homeowner";

const DamageReportPage = () => {
  const authResult = useAuth() as {
    isSignedIn: boolean;
    user?: { id: string; fullName?: string };
  };
  const { isSignedIn, user } = authResult;
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState<
    "voice" | "photo" | "description" | "submitting"
  >("voice");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isSignedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="mb-4 text-lg">Please sign in first</p>
          <Button onClick={() => navigate("/")}>Go to Home</Button>
        </div>
      </div>
    );
  }

  const handleVoiceCommand = (transcript: string) => {
    setDescription(transcript);
    // Auto-advance to photo step after voice input
    setTimeout(() => setStep("photo"), 500);
  };

  const handleImageCapture = (file: File) => {
    setImageFile(file);
    // Convert file to data URL
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImageDataUrl(dataUrl);
      setImageUrl(dataUrl);
    };
    reader.readAsDataURL(file);
    setStep("description");
  };

  const handleImageUrl = (url: string) => {
    setImageUrl(url);
    // If it's already a data URL, store it for API submission
    if (url.startsWith("data:")) {
      setImageDataUrl(url);
    }
  };

  const handleSubmit = async () => {
    if (!imageDataUrl || !description.trim()) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please provide both a photo and description",
      });
      return;
    }

    setLoading(true);
    setStep("submitting");

    try {
      // Call backend API to analyze damage
      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: user?.id,
          imageDataUrl: imageDataUrl,
          description: description.trim(),
          hasInsurance: false, // Will be toggled on diagnosis page
          useGrok: true,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to analyze damage");
      }

      const result = await response.json();
      const reportId = result.report?.id;

      if (!reportId) {
        throw new Error("No report ID returned from server");
      }

      toast({
        title: "Report submitted",
        description: "AI analysis complete! Redirecting to diagnosis...",
      });

      // Give user a moment to see the success message
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Redirect to diagnosis page with the actual report ID
      navigate(`/diagnosis/${reportId}`);
    } catch (error) {
      console.error("Submit error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to analyze damage",
      });
      setStep("description");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-4 px-4 py-4 lg:px-8">
          <Link to="/dashboard">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Report Damage</h1>
            <p className="text-sm text-muted-foreground">
              Use AI to analyze your home damage
            </p>
          </div>
        </div>
      </header>

      <main className="px-4 py-8 lg:px-8">
        <div className="max-w-3xl mx-auto">
          {/* Step Indicator */}
          <div className="mb-8 flex items-center justify-between">
            {(["voice", "photo", "description"] as const).map((s, i) => (
              <div key={s} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold ${
                    step === s ||
                    ["voice", "photo", "description"].indexOf(step) > i
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </div>
                {i < 2 && (
                  <div
                    className={`w-12 h-1 mx-2 ${
                      ["voice", "photo", "description"].indexOf(step) > i
                        ? "bg-primary"
                        : "bg-muted"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Voice Assistant Step */}
          {step === "voice" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  Describe Your Issue
                </CardTitle>
                <CardDescription>
                  Use voice or type to describe the damage in your home
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="rounded-lg bg-primary/5 border border-primary/20 p-6">
                  <VoiceAssistant
                    onTranscript={handleVoiceCommand}
                    greeting="Tell me about the damage or issue you're experiencing in your home. For example: 'I have a leaky pipe in the kitchen' or 'My roof is damaged'"
                    autoSpeak={true}
                  />
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      Or
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium">
                    Type your description
                  </label>
                  <Textarea
                    placeholder="Describe the damage in detail..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button
                  onClick={() => setStep("photo")}
                  disabled={!description.trim()}
                  size="lg"
                  className="w-full"
                >
                  Next: Take Photo
                  <Send className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Photo Step */}
          {step === "photo" && (
            <Card>
              <CardHeader>
                <CardTitle>Capture Damage Photo</CardTitle>
                <CardDescription>
                  Take a clear photo of the damage for AI analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <CameraComponent
                  onImageCapture={handleImageCapture}
                  onImageUrl={handleImageUrl}
                />

                <div className="flex gap-3">
                  <Button
                    onClick={() => setStep("voice")}
                    variant="outline"
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={() => setStep("description")}
                    disabled={!imageFile}
                    className="flex-1"
                  >
                    Next: Review
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Review Step */}
          {step === "description" && (
            <Card>
              <CardHeader>
                <CardTitle>Review Your Report</CardTitle>
                <CardDescription>
                  Verify your damage report before submitting
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {imageUrl && (
                  <div className="rounded-lg overflow-hidden bg-muted">
                    <img
                      src={imageUrl}
                      alt="Damage report"
                      className="w-full h-64 object-cover"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <div className="rounded-lg border border-border bg-muted/50 p-4">
                    <p className="text-sm leading-relaxed">{description}</p>
                  </div>
                </div>

                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-900">
                  <p className="font-medium mb-2">What happens next?</p>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>AI will analyze your photo and description</li>
                    <li>We'll estimate repair cost and materials needed</li>
                    <li>
                      You'll see available contractors for this type of repair
                    </li>
                    <li>You can request quotes and schedule work</li>
                  </ul>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() => setStep("photo")}
                    variant="outline"
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-1"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        Submit Report
                        <Send className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submitting Step */}
          {step === "submitting" && (
            <Card>
              <CardContent className="pt-12 pb-12 text-center space-y-4">
                <div className="flex justify-center">
                  <div className="relative w-16 h-16">
                    <div className="absolute inset-0 bg-primary/20 rounded-full animate-pulse" />
                    <div className="absolute inset-2 bg-primary/10 rounded-full" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Loader2 className="h-8 w-8 text-primary animate-spin" />
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Analyzing Damage</h3>
                  <p className="text-muted-foreground">
                    Our AI is reviewing your report...
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default DamageReportPage;
