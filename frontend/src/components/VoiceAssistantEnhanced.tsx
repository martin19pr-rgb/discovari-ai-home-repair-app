import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
  Mic,
  MicOff,
  MessageSquare,
  Send,
  Copy,
  Volume2,
  VolumeX,
  Sparkles,
} from "lucide-react";

// Web Speech API types
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: ((this: SpeechRecognition, ev: Event) => unknown) | null;
  onresult:
    | ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => unknown)
    | null;
  onerror:
    | ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => unknown)
    | null;
  onend: ((this: SpeechRecognition, ev: Event) => unknown) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface VoiceCommand {
  action: string;
  parameters?: Record<string, string | number | boolean | null>;
  response: string;
  confidence: number;
}

interface AssistantState {
  isListening: boolean;
  transcript: string;
  isProcessing: boolean;
  isSpeaking: boolean;
  lastCommand?: VoiceCommand;
  persona: "diva" | "disco";
}

interface VoiceAssistantEnhancedProps {
  onCommand?: (command: VoiceCommand) => void;
  onNavigate?: (path: string) => void;
  context?:
    | "onboarding"
    | "dashboard"
    | "report"
    | "diagnosis"
    | "matching"
    | "tracking"
    | "payments";
  autoSpeak?: boolean;
  defaultPersona?: "diva" | "disco";
}

const PERSONA_GREETINGS = {
  diva: [
    "Hello gorgeous! I'm Diva, your fabulous home repair assistant. What can I help you with today?",
    "Hey there! Diva at your service. Ready to make your home look amazing?",
    "Darling, I'm here to help you navigate this home repair journey. What's on your mind?",
  ],
  disco: [
    "Hey! I'm Disco, your home repair buddy. Let's get this done right!",
    "What's up? Disco here to help you fix things up. How can I assist?",
    "Ready to roll? I'm Disco, let's tackle this home repair together!",
  ],
};

const VoiceAssistantEnhanced = ({
  onCommand,
  onNavigate,
  context = "dashboard",
  autoSpeak = true,
  defaultPersona = "diva",
}: VoiceAssistantEnhancedProps) => {
  const { toast } = useToast();
  const [state, setState] = useState<AssistantState>({
    isListening: false,
    transcript: "",
    isProcessing: false,
    isSpeaking: false,
    persona: defaultPersona,
  });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthesizerRef = useRef<SpeechSynthesisUtterance | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Text-to-speech with persona voice selection
  const speak = useCallback(
    (text: string, persona?: "diva" | "disco") => {
      if (!("speechSynthesis" in window)) {
        toast({
          title: "Speech Synthesis Not Supported",
          description: "Your browser doesn't support text-to-speech",
          variant: "destructive",
        });
        return;
      }

      window.speechSynthesis.cancel();

      synthesizerRef.current = new SpeechSynthesisUtterance(text);
      synthesizerRef.current.lang = "en-ZA";
      synthesizerRef.current.rate = 1;
      synthesizerRef.current.pitch = persona === "diva" ? 1.3 : 0.9;
      synthesizerRef.current.volume = 1;

      synthesizerRef.current.onstart = () => {
        setState((prev) => ({ ...prev, isSpeaking: true }));
      };

      synthesizerRef.current.onend = () => {
        setState((prev) => ({ ...prev, isSpeaking: false }));
      };

      window.speechSynthesis.speak(synthesizerRef.current);
    },
    [toast],
  );

  // Process voice command via backend API
  const processVoiceCommand = useCallback(
    async (transcript: string) => {
      setState((prev) => ({ ...prev, isProcessing: true }));

      try {
        const response = await fetch("/api/workflow/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript,
            context,
          }),
        });

        if (!response.ok) throw new Error("Failed to process voice command");

        const command: VoiceCommand = await response.json();
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          lastCommand: command,
        }));

        // Speak response with persona
        if (autoSpeak) {
          speak(command.response, state.persona);
        }

        // Execute action if command recognized
        if (command.action !== "unknown" && command.confidence > 0.5) {
          toast({
            title: `${state.persona === "diva" ? "Diva" : "Disco"} Understood`,
            description: command.action,
          });

          onCommand?.(command);

          // Handle navigation commands
          if (command.action === "navigate_dashboard") {
            onNavigate?.("/dashboard");
          } else if (command.action === "navigate_report") {
            onNavigate?.("/report");
          } else if (command.action === "navigate_matching") {
            onNavigate?.(`/matching/${command.parameters?.reportId}`);
          } else if (command.action === "navigate_tracking") {
            onNavigate?.(`/tracking/${command.parameters?.bookingId}`);
          }
        }
      } catch (error) {
        console.error("Voice processing error:", error);
        const errorMsg =
          state.persona === "diva"
            ? "Oops, darling! I had trouble understanding. Could you try again?"
            : "Hmm, I didn't quite catch that. Let's try again!";

        if (autoSpeak) {
          speak(errorMsg, state.persona);
        }

        setState((prev) => ({ ...prev, isProcessing: false }));
      }
    },
    [context, autoSpeak, onCommand, onNavigate, speak, state.persona, toast],
  );

  // Initialize speech recognition
  useEffect(() => {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      toast({
        title: "Unsupported Browser",
        description: "Speech recognition is not supported in your browser",
        variant: "destructive",
      });
      return;
    }

    recognitionRef.current = new SpeechRecognitionAPI();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = "en-ZA";

    recognitionRef.current.onstart = () => {
      setState((prev) => ({ ...prev, isListening: true, transcript: "" }));
    };

    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";

      const startIndex = event.resultIndex || 0;
      for (let i = startIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          final += transcript + " ";
        } else {
          interim += transcript;
        }
      }

      const fullTranscript = (final || interim).trim();
      setState((prev) => ({ ...prev, transcript: fullTranscript }));

      // Clear existing timeout
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      // Process final transcript after 1 second of silence
      if (final.trim()) {
        timeoutRef.current = setTimeout(() => {
          processVoiceCommand(final.trim());
          setState((prev) => ({ ...prev, isListening: false }));
          if (recognitionRef.current) {
            recognitionRef.current.stop();
          }
        }, 1000);
      }
    };

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      toast({
        title: "Listening Error",
        description: `Error: ${event.error}`,
        variant: "destructive",
      });
      setState((prev) => ({ ...prev, isListening: false }));
    };

    recognitionRef.current.onend = () => {
      setState((prev) => ({ ...prev, isListening: false }));
    };

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [processVoiceCommand, toast]);

  // Toggle listening
  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (state.isListening) {
      recognitionRef.current.stop();
    } else {
      setState((prev) => ({ ...prev, transcript: "" }));
      recognitionRef.current.start();
    }
  };

  // Stop speaking
  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setState((prev) => ({ ...prev, isSpeaking: false }));
  };

  // Toggle persona
  const togglePersona = () => {
    const newPersona = state.persona === "diva" ? "disco" : "diva";
    setState((prev) => ({ ...prev, persona: newPersona }));

    const greeting = PERSONA_GREETINGS[newPersona][0];
    speak(greeting, newPersona);
  };

  // Copy transcript
  const copyTranscript = () => {
    navigator.clipboard.writeText(state.transcript);
    toast({
      title: "Copied",
      description: "Transcript copied to clipboard",
    });
  };

  const personaName = state.persona === "diva" ? "Diva" : "Disco";

  return (
    <div className="w-full space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              {personaName} Voice Assistant
            </CardTitle>
            <Badge variant={state.persona === "diva" ? "default" : "secondary"}>
              {personaName}
            </Badge>
          </div>
          <CardDescription>
            {state.persona === "diva"
              ? "Fabulous home repair guidance with style"
              : "Straightforward home repair assistance"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Listening & Control Buttons */}
          <div className="flex items-center gap-2">
            <Button
              onClick={toggleListening}
              variant={state.isListening ? "destructive" : "default"}
              size="lg"
              className="flex-1"
            >
              {state.isListening ? (
                <>
                  <MicOff className="mr-2 h-5 w-5" />
                  Stop Listening
                </>
              ) : (
                <>
                  <Mic className="mr-2 h-5 w-5" />
                  Start Listening
                </>
              )}
            </Button>

            <Button
              onClick={togglePersona}
              variant="outline"
              title={`Switch to ${state.persona === "diva" ? "Disco" : "Diva"}`}
            >
              <Sparkles className="h-5 w-5" />
            </Button>

            {state.isSpeaking && (
              <Button onClick={stopSpeaking} variant="outline">
                <VolumeX className="h-5 w-5" />
              </Button>
            )}
          </div>

          {/* Transcript Display */}
          {state.transcript && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">You said:</p>
                <Button onClick={copyTranscript} variant="ghost" size="sm">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <Textarea
                readOnly
                value={state.transcript}
                className="min-h-20 bg-muted font-medium"
                placeholder="Your voice input will appear here..."
              />
            </div>
          )}

          {/* Processing State */}
          {state.isProcessing && (
            <div className="flex items-center justify-center gap-2 p-4 bg-muted rounded-lg">
              <div className="animate-spin h-4 w-4 border-2 border-primary border-r-transparent rounded-full" />
              <p className="text-sm text-muted-foreground">
                {personaName} is processing your request...
              </p>
            </div>
          )}

          {/* Last Command Result */}
          {state.lastCommand && state.lastCommand.action !== "unknown" && (
            <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
              <p className="font-medium text-sm text-green-900 dark:text-green-100">
                {personaName} understood: {state.lastCommand.action}
              </p>
              {state.lastCommand.parameters && (
                <p className="text-xs text-green-700 dark:text-green-200 mt-1">
                  {JSON.stringify(state.lastCommand.parameters)}
                </p>
              )}
              <p className="text-sm text-green-800 dark:text-green-100 mt-2 italic">
                "{state.lastCommand.response}"
              </p>
            </div>
          )}

          {/* Status Indicator */}
          <div className="flex items-center justify-between text-xs text-muted-foreground p-3 bg-muted rounded">
            <span>
              {state.isListening
                ? "🟢 Listening..."
                : state.isSpeaking
                  ? "🔊 Speaking..."
                  : state.isProcessing
                    ? "⏳ Processing..."
                    : "⚫ Ready"}
            </span>
            <span>South African English (en-ZA)</span>
          </div>

          {/* Quick Commands */}
          <div className="space-y-2">
            <p className="text-xs font-medium">Quick voice commands:</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => speak("Report damage", state.persona)}
                variant="outline"
                size="sm"
              >
                <Volume2 className="mr-1 h-3 w-3" />
                Report Damage
              </Button>
              <Button
                onClick={() => speak("Show contractors", state.persona)}
                variant="outline"
                size="sm"
              >
                <Volume2 className="mr-1 h-3 w-3" />
                Find Contractors
              </Button>
              <Button
                onClick={() => speak("Track my booking", state.persona)}
                variant="outline"
                size="sm"
              >
                <Volume2 className="mr-1 h-3 w-3" />
                Track Booking
              </Button>
              <Button
                onClick={() => speak("Confirm payment", state.persona)}
                variant="outline"
                size="sm"
              >
                <Volume2 className="mr-1 h-3 w-3" />
                Pay Now
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VoiceAssistantEnhanced;
