import { useState, useEffect, useRef, useCallback } from "react";
import { useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Mic,
  MicOff,
  Volume2,
  Loader2,
  AlertTriangle,
  Camera,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

// Add global type declarations for Web Speech API
declare global {
  interface Window {
    webkitSpeechRecognition: new () => SpeechRecognition | undefined;
    SpeechRecognition: new () => SpeechRecognition | undefined;
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => unknown) | null;
  onresult:
    | ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => unknown)
    | null;
  onerror:
    | ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => unknown)
    | null;
  onend: ((this: SpeechRecognition, ev: Event) => unknown) | null;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  readonly isFinal: boolean;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechSynthesisErrorEvent extends Event {
  error?: string;
  message?: string;
}

interface VoiceAssistantProps {
  onTranscript?: (text: string) => void;
  onCommand?: (command: string, transcript: string) => void;
  onWorkflowComplete?: (result: {
    command: ParsedWorkflowCommand;
    success: boolean;
  }) => void;
  autoSpeak?: boolean;
  greeting?: string;
  className?: string;
  enableAdvancedWorkflow?: boolean;
  onCameraTriggered?: () => void;
}

interface ParsedWorkflowCommand {
  intent: "scan" | "report" | "match" | "book" | "check_status" | "explain";
  parameters?: Record<string, unknown>;
  chainedActions?: string[];
  confidence?: number;
  nextStep?: string;
}

export default function VoiceAssistant({
  onTranscript,
  onCommand,
  onWorkflowComplete,
  autoSpeak = false,
  greeting,
  className,
  enableAdvancedWorkflow = true,
  onCameraTriggered,
}: VoiceAssistantProps) {
  const { user } = useUser();
  const navigate = useNavigate();
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [workflowStatus, setWorkflowStatus] = useState<string | null>(null);
  const [parsedCommand, setParsedCommand] =
    useState<ParsedWorkflowCommand | null>(null);
  const [executingActions, setExecutingActions] = useState<string[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthesisRef = useRef<SpeechSynthesis | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();

  // Define speak first since it's used by other callbacks
  const speak = useCallback(
    (text: string) => {
      if (!("speechSynthesis" in window)) {
        console.warn("Speech synthesis not available");
        return;
      }

      const synthesis = window.speechSynthesis;
      synthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-ZA";
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;

      utterance.onstart = () => {
        console.log("[VoiceAssistant] 🔊 Speech synthesis started");
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        console.log("[VoiceAssistant] ✅ Speech synthesis completed");
        setIsSpeaking(false);
      };

      utterance.onerror = (event: Event) => {
        const errorEvent = event as SpeechSynthesisErrorEvent;
        const errorMessage = errorEvent?.error || "Unknown error";

        console.error("[VoiceAssistant] ❌ Speech synthesis error:", {
          error: errorMessage,
          eventType: event.type,
          fullEvent: errorEvent,
          timestamp: new Date().toISOString(),
        });

        setIsSpeaking(false);

        // Only show toast for actual errors; skip benign "interrupted" / "canceled"
        const benign =
          errorMessage === "interrupted" || errorMessage === "canceled";
        if (errorMessage && !benign) {
          console.warn(
            "[VoiceAssistant] Showing error toast for:",
            errorMessage,
          );
          toast({
            title: "Speech Error",
            description: `Could not speak: ${errorMessage}`,
            variant: "destructive",
          });
        }
      };

      synthesis.speak(utterance);
    },
    [toast],
  );

  // Send audio to OpenAI backend
  const sendToOpenAI = useCallback(async (audioBlob: Blob) => {
    try {
      setIsProcessing(true);
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");
      formData.append("type", "voice");

      const response = await fetch("/api/ai/ai-process", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.statusText}`);
      }

      // Response is audio/mpeg - return it for playback
      const audioData = await response.arrayBuffer();
      return audioData;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to process audio";
      setError(message);
      console.error("OpenAI processing error:", err);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  /**
   * Parse voice command using AI reasoning
   */
  const parseVoiceCommand = useCallback(
    async (voiceTranscript: string): Promise<ParsedWorkflowCommand | null> => {
      try {
        setIsProcessing(true);
        setWorkflowStatus("Analyzing your command...");

        const response = await fetch("/api/ai/parse-workflow-command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: voiceTranscript,
            userId: user?.id,
            userLocation: user?.publicMetadata?.location, // If available
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to parse command");
        }

        const result = await response.json();
        const command = result.command as ParsedWorkflowCommand;
        setParsedCommand(command);

        // Auto-execute command without speaking to user (focus on automation, not explanation)
        // Only speak if autoSpeak is explicitly enabled
        if (autoSpeak) {
          const feedback = `I understood: ${command.nextStep || "your request"}`;
          speak(feedback);
        }

        return command;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to parse command";
        setError(message);
        console.error("Command parsing error:", err);
        return null;
      } finally {
        setIsProcessing(false);
        setWorkflowStatus(null);
      }
    },
    [user?.id, user?.publicMetadata?.location, speak],
  );

  /**
   * Execute workflow chain (e.g., scan -> analyze -> match -> book)
   */
  const executeWorkflowChain = useCallback(
    async (command: ParsedWorkflowCommand) => {
      try {
        const rawActions = command.chainedActions || [];
        // Normalize backend action names (scan/analyze/match_contractors/suggest_booking) to UI actions
        const actions = rawActions.map((a) => {
          if (a === "scan") return "camera_capture";
          if (a === "analyze") return "ai_analysis";
          if (a === "match_contractors") return "location_match";
          if (a === "suggest_booking") return "book_contractor";
          return a;
        });
        setExecutingActions([]);

        for (const action of actions) {
          setExecutingActions((prev) => [...prev, action]);
          setWorkflowStatus(`Executing: ${action.replace(/_/g, " ")}`);

          switch (action) {
            case "camera_capture":
              // Silently trigger camera - focus on automation
              if (autoSpeak) speak("Opening camera to capture damage photos.");
              if (onCameraTriggered) {
                onCameraTriggered();
              }
              break;

            case "ai_analysis":
              setWorkflowStatus("Analyzing damage with AI...");
              if (autoSpeak) speak("Our AI is analyzing the damage.");
              break;

            case "location_match":
              setWorkflowStatus("Finding nearby contractors...");
              if (autoSpeak)
                speak("Searching for contractors near your location.");
              navigate("/app/contractors", {
                state: {
                  category: command.parameters?.damageType,
                  fromVoice: true,
                },
              });
              break;

            case "contractor_notify":
              setWorkflowStatus("Notifying contractors...");
              if (autoSpeak) speak("Alerting available contractors.");
              break;

            case "auto_report":
              setWorkflowStatus("Creating damage report...");
              if (autoSpeak) speak("Creating your damage report.");
              navigate("/app/damage/report", {
                state: { prefillData: command.parameters },
              });
              break;

            case "book_contractor":
              setWorkflowStatus("Opening booking interface...");
              if (autoSpeak) speak("Opening the contractor booking page.");
              navigate("/app/contractors", {
                state: { category: command.parameters?.damageType },
              });
              break;
          }

          await new Promise((resolve) => setTimeout(resolve, 800));
        }

        setWorkflowStatus(null);
        setExecutingActions([]);

        if (onWorkflowComplete) {
          onWorkflowComplete({ command, success: true });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Workflow failed";
        setError(message);
        setWorkflowStatus(null);
        console.error("Workflow execution error:", err);
      }
    },
    [onCameraTriggered, navigate, onWorkflowComplete, speak, autoSpeak],
  );

  // Capture audio from microphone
  const captureAudioBlob = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      return new Promise<Blob | null>((resolve) => {
        mediaRecorder.ondataavailable = (event) => {
          audioChunksRef.current.push(event.data);
        };

        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, {
            type: "audio/webm",
          });
          stream.getTracks().forEach((track) => track.stop());
          resolve(audioBlob);
        };

        mediaRecorder.start();
        setTimeout(() => {
          mediaRecorder.stop();
        }, 5000); // 5 second recording max
      });
    } catch (err) {
      console.error("Audio capture error:", err);
      return null;
    }
  }, []);

  // Play audio response
  const playAudioResponse = useCallback((audioData: ArrayBuffer) => {
    try {
      const audio = new Audio(
        URL.createObjectURL(new Blob([audioData], { type: "audio/mpeg" })),
      );
      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => setIsSpeaking(false);
      audio.play();
    } catch (err) {
      console.error("Audio playback error:", err);
    }
  }, []);

  useEffect(() => {
    // Initialize Speech Recognition
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognitionAPI =
        window.webkitSpeechRecognition || window.SpeechRecognition;
      const recognition = new SpeechRecognitionAPI();

      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-ZA"; // South African English

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = async (event: SpeechRecognitionEvent) => {
        const voiceTranscript = event.results[0][0].transcript;
        setTranscript(voiceTranscript);

        if (onTranscript) {
          onTranscript(voiceTranscript);
        }

        // Full workflow: parse any voice command via GPT and chain actions (scan + match, report, book, etc.)
        if (enableAdvancedWorkflow && voiceTranscript.trim().length > 2) {
          const command = await parseVoiceCommand(voiceTranscript);
          if (
            command &&
            command.chainedActions &&
            command.chainedActions.length > 0
          ) {
            await executeWorkflowChain(command);
          } else if (command?.intent && onCommand) {
            onCommand(command.intent, voiceTranscript);
          }
        }

        if (onCommand) {
          onCommand("voice", voiceTranscript);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error("Speech recognition error:", event.message);
        setIsListening(false);

        let errorMessage = "Speech recognition error.";
        switch (event.error) {
          case "no-speech":
            errorMessage = "No speech detected. Please try again.";
            break;
          case "audio-capture":
            errorMessage =
              "Microphone not found. Please check your microphone.";
            break;
          case "not-allowed":
            errorMessage =
              "Microphone permission denied. Please allow microphone access.";
            break;
          case "network":
            errorMessage = "Network error. Please check your connection.";
            break;
        }

        setError(errorMessage);
        toast({
          title: "Voice Error",
          description: errorMessage,
          variant: "destructive",
        });
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setError("Speech recognition not supported in this browser.");
      toast({
        title: "Not Supported",
        description:
          "Your browser does not support speech recognition. Please use Chrome or Edge.",
        variant: "destructive",
      });
    }

    // Initialize Speech Synthesis
    if ("speechSynthesis" in window) {
      synthesisRef.current = window.speechSynthesis;
    }

    // Auto-speak greeting
    if (autoSpeak && greeting) {
      setTimeout(() => {
        speak(greeting);
      }, 500);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (synthesisRef.current) {
        synthesisRef.current.cancel();
      }
    };
  }, [
    autoSpeak,
    greeting,
    onCommand,
    onTranscript,
    speak,
    toast,
    enableAdvancedWorkflow,
    parseVoiceCommand,
    executeWorkflowChain,
  ]);

  const startListening = () => {
    if (!recognitionRef.current) {
      toast({
        title: "Not Supported",
        description: "Speech recognition not available.",
        variant: "destructive",
      });
      return;
    }

    try {
      recognitionRef.current.start();
    } catch (err) {
      console.error("Error starting recognition:", err);
      toast({
        title: "Error",
        description: "Could not start voice recognition.",
        variant: "destructive",
      });
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const stopSpeaking = () => {
    if (synthesisRef.current) {
      synthesisRef.current.cancel();
      setIsSpeaking(false);
    }
  };

  const toggleListening = async () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Handle image scan for damage report
  const handleImageScan = async (file: File) => {
    try {
      setIsProcessing(true);
      setError(null);

      const formData = new FormData();
      formData.append("audio", file, file.name);
      formData.append("type", "scan");

      const response = await fetch("/api/ai/ai-process", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.statusText}`);
      }

      const result = await response.json();
      const analysisText = result.analysis || "Image analyzed successfully";
      setTranscript(analysisText);
      speak(analysisText);

      if (onTranscript) {
        onTranscript(analysisText);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to analyze image";
      setError(message);
      toast({
        title: "Image Analysis Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      {/* Workflow Status Alert */}
      {workflowStatus && (
        <Alert>
          <Loader2 className="h-4 w-4 animate-spin" />
          <AlertDescription>{workflowStatus}</AlertDescription>
        </Alert>
      )}

      {/* Executing Actions Display */}
      {executingActions.length > 0 && (
        <div className="w-full bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-sm font-medium text-blue-900 mb-2">
            Executing workflow:
          </p>
          <div className="space-y-1">
            {executingActions.map((action, idx) => (
              <div
                key={idx}
                className="text-sm text-blue-700 flex items-center gap-2"
              >
                {idx === executingActions.length - 1 ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <span>✓</span>
                )}
                {action.replace(/_/g, " ")}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parsed Command Display */}
      {parsedCommand && (
        <div className="w-full bg-green-50 border border-green-200 rounded-lg p-3">
          <p className="text-sm font-medium text-green-900 mb-1">
            Parsed Intent:{" "}
            <span className="font-bold">{parsedCommand.intent}</span>
          </p>
          {parsedCommand.confidence && (
            <p className="text-xs text-green-700">
              Confidence: {Math.round(parsedCommand.confidence * 100)}%
            </p>
          )}
        </div>
      )}

      {/* Main Mic Button */}
      <div className="relative">
        <Button
          onClick={toggleListening}
          disabled={!recognitionRef.current || isSpeaking || isProcessing}
          size="lg"
          variant={isListening ? "destructive" : "default"}
          className={cn(
            "rounded-full w-16 h-16 relative",
            isListening && "animate-pulse",
          )}
        >
          {isListening ? (
            <MicOff className="h-6 w-6" />
          ) : isProcessing ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Mic className="h-6 w-6" />
          )}
        </Button>

        {isListening && (
          <div className="absolute inset-0 rounded-full border-4 border-red-500 animate-ping opacity-75" />
        )}
      </div>

      {/* Image Scan Button */}
      <label className="cursor-pointer">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) handleImageScan(file);
          }}
          disabled={isProcessing}
          className="hidden"
        />
        <Button
          variant="outline"
          size="sm"
          disabled={isProcessing}
          asChild
          className="gap-2 cursor-pointer"
        >
          <span>
            <Camera className="h-4 w-4" />
            Scan Damage
          </span>
        </Button>
      </label>

      {isSpeaking && (
        <Button
          onClick={stopSpeaking}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <Volume2 className="h-4 w-4" />
          Stop Speaking
        </Button>
      )}

      {transcript && (
        <div className="mt-2 p-4 bg-muted rounded-lg max-w-md text-center">
          <p className="text-sm text-muted-foreground mb-1">You said:</p>
          <p className="font-medium">{transcript}</p>
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isProcessing && (
        <p className="text-sm text-muted-foreground text-center max-w-md flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          Processing with AI...
        </p>
      )}

      {!recognitionRef.current && (
        <p className="text-sm text-muted-foreground text-center max-w-md">
          Voice assistant requires a browser with speech recognition support
          (Chrome, Edge, Safari).
        </p>
      )}
    </div>
  );
}
