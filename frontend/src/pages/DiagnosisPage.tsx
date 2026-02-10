import { useState, useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowLeft,
  Shield,
  AlertCircle,
  Zap,
  TrendingUp,
  CheckCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";
import homeownerApi from "@/api/homeowner";

// Define types for report data to fix 'unknown' errors
interface EstimatedCostRange {
  min: number;
  max: number;
  currency: string;
}

interface PriceCalc {
  baseCost: number;
  severityMultiplier: number;
  finalEstimate: number;
  insuranceDiscount: number;
  insuranceAdjustedPrice: number;
}

interface AIAnalysis {
  damageType: string;
  severity: string;
  estimatedCostRange: EstimatedCostRange;
  materials: string[];
  description: string;
  recommendedActions: string[];
}

interface ReportData {
  id: string;
  ai_analysis: {
    vision?: Record<string, unknown>;
    reasoning?: AIAnalysis; // Typed for reasoning
  };
  price_calc?: PriceCalc;
  description?: string;
  image_url?: string;
}

const DiagnosisPage = () => {
  const authResult = useAuth() as {
    isSignedIn: boolean;
    user?: { id: string; fullName?: string };
  };
  const { isSignedIn, user } = authResult;
  const navigate = useNavigate();
  const { reportId } = useParams();
  const { toast } = useToast();

  const [report, setReport] = useState<ReportData | null>(null);
  const [diagnosis, setDiagnosis] = useState<AIAnalysis | null>(null);
  const [hasInsurance, setHasInsurance] = useState(false);
  const [pricing, setPricing] = useState<PriceCalc | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (!isSignedIn || !reportId) {
      navigate("/");
      return;
    }

    const fetchReport = async () => {
      try {
        setInitialLoading(true);
        // Fetch the report data from the backend
        const response = await fetch(`/api/ai/reports/${user?.id}`);
        if (!response.ok) throw new Error("Failed to fetch reports");

        const data = await response.json();
        const foundReport = data.reports?.find(
          (r: ReportData) => r.id === reportId
        );

        if (!foundReport) {
          toast({
            variant: "destructive",
            title: "Report not found",
          });
          navigate("/report");
          return;
        }

        setReport(foundReport);
        setPricing(foundReport.price_calc || null);

        // Extract diagnosis from AI analysis with defaults
        const analysisResult = foundReport.ai_analysis?.reasoning || {};
        setDiagnosis({
          damageType: (analysisResult.damageType as string) || "Unidentified Damage",
          severity: (analysisResult.severity as string) || "medium",
          estimatedCostRange: (analysisResult.estimatedCostRange as EstimatedCostRange) || { min: 3000, max: 5000, currency: 'ZAR' },
          materials: (analysisResult.materials as string[]) || [],
          description: (analysisResult.description as string) || foundReport.description || "Damage detected from analysis",
          recommendedActions: (analysisResult.recommendedActions as string[]) || [
            "Professional inspection recommended",
            "Document the damage with photos",
            "Contact qualified contractors",
            "Review insurance coverage",
          ],
        });
      } catch (error) {
        console.error("Fetch report error:", error);
        toast({
          variant: "destructive",
          title: "Error loading report",
        });
        navigate("/report");
      } finally {
        setInitialLoading(false);
      }
    };

    fetchReport();
  }, [isSignedIn, reportId, user?.id, navigate, toast]);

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

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
          </div>
          <p className="text-lg">Loading diagnosis...</p>
        </div>
      </div>
    );
  }

  if (!diagnosis || !pricing || !report) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <p className="text-lg text-red-600">Failed to load report data</p>
          <Button onClick={() => navigate("/report")}>Back to Reports</Button>
        </div>
      </div>
    );
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "low":
        return "bg-green-50 border-green-200 text-green-900";
      case "medium":
        return "bg-yellow-50 border-yellow-200 text-yellow-900";
      case "high":
        return "bg-red-50 border-red-200 text-red-900";
      default:
        return "bg-gray-50 border-gray-200 text-gray-900";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "low":
        return <CheckCircle className="h-5 w-5" />;
      case "medium":
        return <AlertCircle className="h-5 w-5" />;
      case "high":
        return <AlertTriangle className="h-5 w-5" />;
      default:
        return <Zap className="h-5 w-5" />;
    }
  };

  const currentPrice = hasInsurance
    ? pricing.insuranceAdjustedPrice
    : pricing.finalEstimate;

  const handleToggleInsurance = () => {
    setHasInsurance(!hasInsurance);
    toast({
      title: hasInsurance ? "Insurance removed" : "Insurance applied",
      description: hasInsurance
        ? "Price updated without insurance discount"
        : `You saved R${pricing.insuranceDiscount.toLocaleString()} with insurance coverage!`,
    });
  };

  const handleMatchContractors = () => {
    setLoading(true);
    setTimeout(() => {
      navigate(`/matching/${reportId}`, {
        state: {
          diagnosis,
          hasInsurance,
          estimatedCost: currentPrice,
        },
      });
    }, 500);
  };

  return (
    <div className="min-h-screen w-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-4 px-4 py-4 lg:px-8">
          <Link to="/report">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Damage Diagnosis</h1>
            <p className="text-sm text-muted-foreground">
              AI Analysis Results for Report #{reportId}
            </p>
          </div>
        </div>
      </header>

      <main className="px-4 py-8 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Damage Type and Severity */}
          <Card className={`border-2 ${getSeverityColor(diagnosis.severity)}`}>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <CardTitle className="text-2xl mb-2">
                    {diagnosis.damageType}
                  </CardTitle>
                  <CardDescription className="text-base">
                    {diagnosis.description}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {getSeverityIcon(diagnosis.severity)}
                  <Badge className="capitalize">{diagnosis.severity}</Badge>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Pricing and Insurance */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Cost Estimate */}
            <Card>
              <CardHeader>
                <CardTitle>Cost Estimate</CardTitle>
                <CardDescription>Based on AI analysis</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Base Cost:</span>
                    <span>R{pricing.baseCost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Severity Multiplier:</span>
                    <span className="font-medium">
                      {pricing.severityMultiplier}x
                    </span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between font-semibold">
                    <span>Estimated Cost:</span>
                    <span>R{pricing.finalEstimate.toLocaleString()}</span>
                  </div>
                </div>

                {hasInsurance && (
                  <div className="rounded-lg bg-green-50 border border-green-200 p-3">
                    <div className="flex justify-between text-sm font-medium text-green-900">
                      <span>Insurance Discount (20%):</span>
                      <span className="text-green-600">
                        -R{pricing.insuranceDiscount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                <div
                  className={`rounded-lg p-4 ${hasInsurance ? "bg-primary/5 border-2 border-primary" : "bg-muted"}`}
                >
                  <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">
                    Total Cost
                  </p>
                  <p className="text-3xl font-bold text-primary">
                    R{currentPrice.toLocaleString()}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Insurance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Insurance Coverage
                </CardTitle>
                <CardDescription>
                  Apply insurance to reduce costs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 space-y-2">
                  <p className="font-medium text-blue-900">
                    Coverage Available
                  </p>
                  <p className="text-sm text-blue-800">
                    This damage type is typically covered by home insurance.
                  </p>
                </div>

                <Button
                  onClick={handleToggleInsurance}
                  variant={hasInsurance ? "default" : "outline"}
                  className="w-full"
                >
                  {hasInsurance ? (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Insurance Applied
                    </>
                  ) : (
                    <>
                      <Shield className="mr-2 h-4 w-4" />
                      Apply Insurance
                    </>
                  )}
                </Button>

                {hasInsurance && (
                  <div className="text-center text-sm text-green-600 font-medium">
                    Saving R{pricing.insuranceDiscount.toLocaleString()} with
                    insurance!
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Materials and Actions */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Materials Needed */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Materials Needed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {diagnosis.materials.map((material, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>{material}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Recommended Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Recommended Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {diagnosis.recommendedActions.map((action, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary font-semibold text-xs flex-shrink-0">
                        {i + 1}
                      </div>
                      <span className="pt-1">{action}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>

          {/* Next Steps */}
          <div className="rounded-lg border border-border bg-card p-6 space-y-4">
            <h3 className="font-semibold text-lg">What Happens Next?</h3>
            <div className="space-y-3 text-sm">
              <p>
                <span className="font-medium">1. Match with contractors:</span>{" "}
                We'll find available contractors who specialize in{" "}
                {diagnosis.damageType.split("-")[0]} // Fixed: .split on string (damageType is string)
              </p>
              <p>
                <span className="font-medium">2. Review quotes:</span> Compare
                prices and experience from local professionals
              </p>
              <p>
                <span className="font-medium">3. Schedule work:</span> Book your
                preferred contractor and track progress in real-time
              </p>
              <p>
                <span className="font-medium">4. Payment:</span> Secure payment
                via Stripe after work completion
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Link to="/report" className="flex-1">
              <Button variant="outline" className="w-full">
                Report Another Issue
              </Button>
            </Link>
            <Button
              onClick={handleMatchContractors}
              disabled={loading}
              className="flex-1"
            >
              {loading ? "Finding contractors..." : "Find Contractors"}
              <Zap className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DiagnosisPage;