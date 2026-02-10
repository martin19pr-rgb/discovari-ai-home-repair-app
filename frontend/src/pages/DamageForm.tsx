import { useState } from "react";
import { getDamagePricing } from "../api/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import CameraScanner from "@/components/CameraScanner";
import { Badge } from "@/components/ui/badge";
import { Camera, Brain, CheckCircle } from "lucide-react";

export default function DamageForm() {
  const [propertyType, setPropertyType] = useState("House");
  const [location, setLocation] = useState("Bathroom");
  const [description, setDescription] = useState(
    "Pipe leaking under sink, water pooling on floor",
  );
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Camera scanner state
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [capturedImages, setCapturedImages] = useState<
    Array<{ blob: Blob; dataUrl: string }>
  >([]);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getDamagePricing({
        propertyType,
        location,
        description,
      });
      setResult(response);
    } catch (err: Error | unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to analyze damage";
      setError(errorMsg);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleImageCapture = (blob: Blob, dataUrl: string) => {
    setCapturedImages((prev) => [...prev, { blob, dataUrl }]);
  };

  const handleAIAnalysis = (analysis: Record<string, unknown>) => {
    setAiAnalysis(analysis);
    // Auto-fill description based on AI analysis
    const vision = (analysis.vision as Record<string, unknown>) || {};
    if (typeof vision.description === "string") {
      setDescription(vision.description);
    }
    // Update result with AI analysis
    setResult({
      ...result,
      aiAnalysis: analysis,
      pricing: analysis.pricing,
    });
  };

  return (
    <div className="container mx-auto max-w-3xl py-8 px-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            AI Damage Analysis & Pricing
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Scan damage with AI camera or describe manually for instant pricing
            analysis using OpenAI Vision & xAI Grok.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Camera Scanner Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">AI Camera Scanner</Label>
              <Button
                onClick={() => setIsScannerOpen(true)}
                disabled={capturedImages.length >= 5}
                variant="outline"
                size="sm"
              >
                <Camera className="h-4 w-4 mr-2" />
                Scan Damage ({capturedImages.length}/5)
              </Button>
            </div>

            {/* Captured Images Preview */}
            {capturedImages.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {capturedImages.map((img, index) => (
                  <div key={index} className="relative">
                    <img
                      src={img.dataUrl}
                      alt={`Captured ${index + 1}`}
                      className="w-full h-24 object-cover rounded border"
                    />
                    <Badge className="absolute top-1 right-1 text-xs">
                      #{index + 1}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Analysis Results */}
          {aiAnalysis && (
            <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <h3 className="font-semibold">AI Analysis Results</h3>
                <Badge variant="outline" className="text-xs">
                  {aiAnalysis.reasoning_source === "grok" ? "xAI Grok" : "Groq"}
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium mb-2">Detected Issues:</h4>
                  <div className="flex flex-wrap gap-1">
                    {aiAnalysis.vision.detected_issues.map(
                      (issue: string, index: number) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="text-xs"
                        >
                          {issue}
                        </Badge>
                      ),
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-2">Severity:</h4>
                  <Badge
                    variant={
                      aiAnalysis.vision.severity === "high"
                        ? "destructive"
                        : aiAnalysis.vision.severity === "medium"
                          ? "default"
                          : "secondary"
                    }
                  >
                    {aiAnalysis.vision.severity.toUpperCase()}
                  </Badge>
                </div>
              </div>

              {aiAnalysis.pricing && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Estimated Cost:</h4>
                  <div className="text-lg font-bold text-primary">
                    {aiAnalysis.pricing.currency}{" "}
                    {aiAnalysis.pricing.totalPrice.toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="border-t pt-4">
            <div className="text-sm text-muted-foreground mb-4">
              Or manually describe the damage below:
            </div>
            <div className="space-y-2">
              <Label htmlFor="propertyType">Property Type</Label>
              <Input
                id="propertyType"
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                placeholder="House"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Damage Location</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bathroom"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Damage Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the damage"
                rows={4}
              />
            </div>

            <Button onClick={submit} disabled={loading} className="w-full">
              {loading ? "Analyzing…" : "Analyze Damage"}
            </Button>

            {error && <p className="text-sm text-red-600">{error}</p>}

            {result && (
              <div className="border rounded-md p-4 bg-muted/30">
                <pre className="text-sm whitespace-pre-wrap">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Camera Scanner Dialog */}
      <CameraScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onCapture={handleImageCapture}
        onAnalysis={handleAIAnalysis}
        enableAI={true}
        maxImages={5}
        existingImages={capturedImages.length}
      />
    </div>
  );
}
