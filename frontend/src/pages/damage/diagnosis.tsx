import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, CheckCircle, Clock, DollarSign, Shield, ArrowRight, MessageCircle } from 'lucide-react';
import { apiService, DiagnosisResult } from '@/services/apiService';
import { PricingEngine } from '@/services/pricingEngine';
import VoiceAssistant from '@/components/VoiceAssistant';
import { generateDiagnosisExplanation } from '@/services/aiService';
import { useToast } from '@/components/ui/use-toast';
import { useWorkflow } from '@/contexts/WorkflowContext';

export default function DiagnosisResultPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { updateWorkflow, canProceedToStep } = useWorkflow();
  
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(
    location.state?.diagnosis || null
  );
  const [loading, setLoading] = useState(!diagnosis);
  const [error, setError] = useState<string | null>(null);
  const [showInsurance, setShowInsurance] = useState(false);

  useEffect(() => {
    if (!diagnosis && id) {
      fetchDiagnosis();
    }
  }, [id]);

  const fetchDiagnosis = async () => {
    try {
      setLoading(true);
      // In production, fetch from API
      // const result = await apiService.getDiagnosis(id);
      // setDiagnosis(result);
      setLoading(false);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleProceedToMatching = () => {
    if (!diagnosis) {
      toast({
        title: 'No diagnosis available',
        description: 'Please complete damage diagnosis first.',
        variant: 'destructive',
      });
      return;
    }

    if (!canProceedToStep('/app/contractors')) {
      toast({
        title: 'Cannot proceed',
        description: 'Please complete all required steps first.',
        variant: 'destructive',
      });
      return;
    }

    // Smooth transition to contractors page
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      navigate('/app/contractors', { 
        state: { 
          damageReportId: diagnosis.damage_report_id,
          category: diagnosis.category,
          diagnosis: diagnosis,
        } 
      });
    }, 300);
  };

  const handleVoiceCommand = (command: string, transcript: string) => {
    if (command === 'explain' && diagnosis) {
      // Use enhanced AI explanation
      const explanation = generateDiagnosisExplanation(
        diagnosis.category,
        diagnosis.severity,
        diagnosis.description
      );
      
      const fullExplanation = `${explanation.empathetic} ${explanation.cause}. Estimated cost: ${PricingEngine.formatRange(diagnosis.price_estimate.min, diagnosis.price_estimate.max)}.`;
      
      // Voice assistant will handle speaking this
      toast({
        title: 'AI Explanation',
        description: fullExplanation,
      });
    } else if (command === 'schedule' || transcript.toLowerCase().includes('book') || transcript.toLowerCase().includes('find contractor')) {
      handleProceedToMatching();
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="text-center">Loading diagnosis...</div>
      </div>
    );
  }

  if (error || !diagnosis) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error || 'Diagnosis not found'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const severityColors = {
    Low: 'bg-green-100 text-green-800 border-green-300',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    High: 'bg-orange-100 text-orange-800 border-orange-300',
    Emergency: 'bg-red-100 text-red-800 border-red-300',
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Damage Diagnosis</h1>
        <p className="text-muted-foreground">
          AI analysis complete. Review the diagnosis and proceed to find contractors.
        </p>
      </div>

      {/* Voice Assistant */}
      <div className="mb-6 border rounded-lg p-4 bg-muted/50">
        <VoiceAssistant
          onCommand={handleVoiceCommand}
          autoSpeak={false}
          greeting="Ask me to explain the diagnosis or say 'book' to find contractors."
        />
      </div>

      {/* Diagnosis Card */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl mb-2">{diagnosis.category} Issue</CardTitle>
              <CardDescription>{diagnosis.description}</CardDescription>
            </div>
            <Badge className={severityColors[diagnosis.severity]}>
              {diagnosis.severity}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Cause */}
          {diagnosis.cause && (
            <div>
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Possible Causes
              </h3>
              <p className="text-muted-foreground">{diagnosis.cause}</p>
            </div>
          )}

          {/* Risks */}
          {diagnosis.risks && diagnosis.risks.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2">Risks if Left Untreated</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                {diagnosis.risks.map((risk, index) => (
                  <li key={index}>{risk}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommended Fixes */}
          {diagnosis.recommended_fixes && diagnosis.recommended_fixes.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Recommended Solutions
              </h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                {diagnosis.recommended_fixes.map((fix, index) => (
                  <li key={index}>{fix}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Price Estimate */}
      <Card className="mb-6 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Price Estimate
          </CardTitle>
          <CardDescription>
            Based on South African market rates ({diagnosis.price_estimate.confidence} confidence)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="text-3xl font-bold text-primary mb-2">
                {PricingEngine.formatRange(diagnosis.price_estimate.min, diagnosis.price_estimate.max)}
              </div>
              <p className="text-sm text-muted-foreground">
                Average: {PricingEngine.formatPrice(diagnosis.price_estimate.average)}
              </p>
            </div>

            {/* Breakdown */}
            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Labor</span>
                <span className="font-medium">{PricingEngine.formatPrice(diagnosis.price_estimate.breakdown.labor)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Materials</span>
                <span className="font-medium">{PricingEngine.formatPrice(diagnosis.price_estimate.breakdown.materials)}</span>
              </div>
              {diagnosis.price_estimate.breakdown.travel && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Travel</span>
                  <span className="font-medium">{PricingEngine.formatPrice(diagnosis.price_estimate.breakdown.travel)}</span>
                </div>
              )}
              {diagnosis.price_estimate.breakdown.emergencyFee && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Emergency Fee</span>
                  <span className="font-medium">{PricingEngine.formatPrice(diagnosis.price_estimate.breakdown.emergencyFee)}</span>
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="border-t pt-4">
              <ul className="text-xs text-muted-foreground space-y-1">
                {diagnosis.price_estimate.notes.map((note, index) => (
                  <li key={index}>• {note}</li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Insurance Offer */}
      {!showInsurance && (
        <Alert className="mb-6 border-blue-200 bg-blue-50">
          <Shield className="h-4 w-4 text-blue-600" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              This repair qualifies for our insurance coverage. Protect your home for just R200/month.
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowInsurance(true)}
              className="ml-4"
            >
              View Plans
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {showInsurance && (
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle>Insurance Coverage Available</CardTitle>
            <CardDescription>
              Get coverage for this type of repair starting at R200/month
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              onClick={() => navigate('/insurance')}
              className="w-full"
            >
              View Insurance Plans
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4">
        <Button
          onClick={handleProceedToMatching}
          size="lg"
          className="flex-1"
        >
          Find Contractors
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          onClick={() => navigate('/damage/report')}
        >
          Report Another Issue
        </Button>
      </div>

      {/* AI Analysis */}
      {diagnosis.ai_analysis && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">AI Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{diagnosis.ai_analysis}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
