import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Camera, X, RefreshCw, Brain, AlertTriangle, CheckCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

interface CameraScannerProps {
  onCapture: (imageBlob: Blob, imageDataUrl: string) => void;
  onAnalysis?: (analysis: AIAnalysis) => void;
  onClose: () => void;
  isOpen: boolean;
  maxImages?: number;
  existingImages?: number;
  enableAI?: boolean;
}

interface AIAnalysis {
  vision: {
    detected_issues: string[];
    severity: 'low' | 'medium' | 'high';
    confidence: number;
    description: string;
  };
  reasoning?: {
    interpreted_issue: string;
    severity_level: 'low' | 'medium' | 'high';
    recommended_trade: string;
    insurance_recommended: boolean;
    estimated_labor_hours: number;
    base_cost_zar: {
      min: number;
      max: number;
      avg: number;
    };
    notes: string;
  };
  pricing?: {
    totalPrice: number;
    currency: string;
    breakdown: {
      labor: number;
      materials: number;
      total: number;
    };
  };
  reasoning_source: 'grok' | 'groq';
}

export default function CameraScanner({
  onCapture,
  onAnalysis,
  onClose,
  isOpen,
  maxImages = 5,
  existingImages = 0,
  enableAI = true,
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    try {
      setError(null);
      
      // Request camera access (environment-facing for back camera)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Use back camera on mobile
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error('Error accessing camera:', err);
      setError(
        err.name === 'NotAllowedError'
          ? 'Camera access denied. Please allow camera access in your browser settings.'
          : err.name === 'NotFoundError'
          ? 'No camera found. Please connect a camera or use file upload.'
          : 'Failed to access camera. Please try again or use file upload.'
      );
      toast({
        title: 'Camera Error',
        description: error || 'Could not access camera',
        variant: 'destructive',
      });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || existingImages >= maxImages) {
      if (existingImages >= maxImages) {
        toast({
          title: 'Maximum images reached',
          description: `You can upload up to ${maxImages} images.`,
          variant: 'destructive',
        });
      }
      return;
    }

    setIsCapturing(true);

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);

      canvas.toBlob(
        async (blob) => {
          if (blob) {
            const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
            
            // First capture the photo
            onCapture(blob, dataUrl);
            setIsCapturing(false);
            
            toast({
              title: 'Photo captured',
              description: 'Photo has been added to your report.',
            });

            // Then perform AI analysis if enabled
            if (enableAI && onAnalysis) {
              await analyzeImage(dataUrl);
            }
          } else {
            setIsCapturing(false);
            toast({
              title: 'Capture failed',
              description: 'Failed to capture photo. Please try again.',
              variant: 'destructive',
            });
          }
        },
        'image/jpeg',
        0.9
      );
    } else {
      setIsCapturing(false);
      toast({
        title: 'Capture failed',
        description: 'Failed to initialize camera. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const analyzeImage = async (imageDataUrl: string) => {
    if (!enableAI || !onAnalysis) return;

    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setAnalysisResult(null);

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setAnalysisProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      // Call AI analysis API
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: 'demo-user', // In production, get from auth
          imageDataUrl,
          description: 'Analyze this plumbing damage issue',
          hasInsurance: false,
          useGrok: true, // Use Grok for enhanced reasoning
        }),
      });

      clearInterval(progressInterval);
      setAnalysisProgress(100);

      if (!response.ok) {
        throw new Error('AI analysis failed');
      }

      const data = await response.json();
      
      if (data.success && data.report) {
        const analysis: AIAnalysis = {
          vision: data.report.ai_analysis.vision,
          reasoning: data.report.ai_analysis.reasoning,
          pricing: data.finalPrice,
          reasoning_source: data.reasoningSource,
        };

        setAnalysisResult(analysis);
        onAnalysis(analysis);

        toast({
          title: 'AI Analysis Complete',
          description: `Detected: ${analysis.vision.detected_issues.join(', ')}`,
        });
      }
    } catch (error: any) {
      console.error('AI Analysis error:', error);
      toast({
        title: 'AI Analysis Failed',
        description: 'Could not analyze the image. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsAnalyzing(false);
      setTimeout(() => setAnalysisProgress(0), 1000);
    }
  };

  const switchCamera = async () => {
    stopCamera();
    await new Promise(resolve => setTimeout(resolve, 100));
    startCamera();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[90vw] md:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            AI Camera Scanner
            {enableAI && <Brain className="h-4 w-4 text-primary" />}
          </DialogTitle>
          <DialogDescription>
            Take a photo of the damage for instant AI analysis. Tap the camera button to capture.
            {enableAI && (
              <span className="block mt-1 text-xs text-primary">
                Powered by OpenAI Vision & xAI Grok for intelligent problem detection
              </span>
            )}
            {existingImages > 0 && (
              <span className="block mt-1 text-xs">
                {existingImages} of {maxImages} images added
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
          {error ? (
            <div className="flex items-center justify-center h-full text-white p-8 text-center">
              <div>
                <p className="mb-4">{error}</p>
                <Button onClick={startCamera} variant="outline">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Try Again
                </Button>
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {!streamRef.current && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                  <div className="text-center">
                    <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
                    <p>Initializing camera...</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* AI Analysis Progress */}
        {isAnalyzing && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary animate-pulse" />
              <span className="text-sm font-medium">AI Analysis in Progress...</span>
            </div>
            <Progress value={analysisProgress} className="w-full" />
            <div className="text-xs text-muted-foreground">
              {analysisProgress < 30 && "Analyzing image with OpenAI Vision..."}
              {analysisProgress >= 30 && analysisProgress < 70 && "Processing with xAI Grok..."}
              {analysisProgress >= 70 && analysisProgress < 90 && "Calculating repair estimates..."}
              {analysisProgress >= 90 && "Finalizing analysis..."}
            </div>
          </div>
        )}

        {/* AI Analysis Results */}
        {analysisResult && (
          <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <h3 className="font-semibold">AI Analysis Results</h3>
              <Badge variant="outline" className="text-xs">
                {analysisResult.reasoning_source === 'grok' ? 'xAI Grok' : 'Groq'}
              </Badge>
            </div>

            {/* Detected Issues */}
            <div>
              <h4 className="text-sm font-medium mb-2">Detected Issues:</h4>
              <div className="flex flex-wrap gap-1">
                {analysisResult.vision.detected_issues.map((issue, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {issue}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Severity */}
            <div>
              <h4 className="text-sm font-medium mb-2">Severity:</h4>
              <Badge 
                variant={analysisResult.vision.severity === 'high' ? 'destructive' : 
                        analysisResult.vision.severity === 'medium' ? 'default' : 'secondary'}
              >
                {analysisResult.vision.severity.toUpperCase()}
              </Badge>
            </div>

            {/* Reasoning */}
            {analysisResult.reasoning && (
              <div>
                <h4 className="text-sm font-medium mb-2">AI Assessment:</h4>
                <p className="text-sm text-muted-foreground">
                  {analysisResult.reasoning.interpreted_issue}
                </p>
                <div className="mt-2 text-xs">
                  <p><strong>Recommended Trade:</strong> {analysisResult.reasoning.recommended_trade}</p>
                  <p><strong>Estimated Hours:</strong> {analysisResult.reasoning.estimated_labor_hours}</p>
                  <p><strong>Insurance Recommended:</strong> {analysisResult.reasoning.insurance_recommended ? 'Yes' : 'No'}</p>
                </div>
              </div>
            )}

            {/* Pricing */}
            {analysisResult.pricing && (
              <div>
                <h4 className="text-sm font-medium mb-2">Estimated Cost:</h4>
                <div className="text-lg font-bold text-primary">
                  {analysisResult.pricing.currency} {analysisResult.pricing.totalPrice.toLocaleString()}
                </div>
                {analysisResult.pricing.breakdown && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Labor: {analysisResult.pricing.currency} {analysisResult.pricing.breakdown.labor} | 
                    Materials: {analysisResult.pricing.currency} {analysisResult.pricing.breakdown.materials}
                  </div>
                )}
              </div>
            )}

            {/* Confidence */}
            <div>
              <h4 className="text-sm font-medium mb-2">Confidence:</h4>
              <div className="flex items-center gap-2">
                <Progress value={analysisResult.vision.confidence * 100} className="flex-1" />
                <span className="text-xs text-muted-foreground">
                  {Math.round(analysisResult.vision.confidence * 100)}%
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-center gap-4">
          <Button
            onClick={capturePhoto}
            disabled={isCapturing || isAnalyzing || !!error || existingImages >= maxImages || !streamRef.current}
            size="lg"
            className="rounded-full w-16 h-16"
          >
            {isAnalyzing ? (
              <Brain className="h-6 w-6 animate-pulse" />
            ) : (
              <Camera className="h-6 w-6" />
            )}
          </Button>
          {navigator.mediaDevices.getSupportedConstraints().facingMode && (
            <Button
              onClick={switchCamera}
              variant="outline"
              size="lg"
              disabled={!!error || isAnalyzing}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Switch Camera
            </Button>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
