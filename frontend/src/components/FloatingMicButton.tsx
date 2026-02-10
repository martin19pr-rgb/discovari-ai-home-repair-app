import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Mic, MicOff, Volume2, AlertCircle, CheckCircle2 } from "lucide-react";
import { useVoiceAssistant } from "@/hooks/use-voice-assistant";
import { Persona, PERSONA_CONFIG } from "@/services/voiceAssistantService";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface FloatingMicButtonProps {
  context?: string;
  showConsent?: boolean;
}

export function FloatingMicButton({
  context = "default",
  showConsent = true,
}: FloatingMicButtonProps) {
  const [hasConsent, setHasConsent] = useState(false);
  const [showPersonaSelector, setShowPersonaSelector] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<Persona>("diva");
  const [showTranscript, setShowTranscript] = useState(false);

  const { toast } = useToast();

  const {
    isListening,
    isProcessing,
    isSpeaking,
    transcript,
    lastCommand,
    error,
    startListening,
    stopListening,
    toggleListening,
  } = useVoiceAssistant({
    context,
    onNavigate: (path) => {
      toast({
        title: "Navigating...",
        description: `Moving to ${path}`,
        duration: 2000,
      });
    },
  });

  // Check for consent on mount
  useEffect(() => {
    if (showConsent) {
      const stored = localStorage.getItem("voiceAssistantConsent");
      const storedPersona = localStorage.getItem(
        "voiceAssistantPersona",
      ) as Persona | null;

      setHasConsent(stored === "true");
      if (storedPersona) {
        setSelectedPersona(storedPersona);
      } else if (!stored) {
        setShowPersonaSelector(true);
      }
    } else {
      setHasConsent(true);
    }
  }, [showConsent]);

  const handleConsentAndSelectPersona = (persona: Persona) => {
    localStorage.setItem("voiceAssistantConsent", "true");
    localStorage.setItem("voiceAssistantPersona", persona);
    setSelectedPersona(persona);
    setHasConsent(true);
    setShowPersonaSelector(false);

    toast({
      title: `Welcome to ${PERSONA_CONFIG[persona].name}!`,
      description: `Your voice assistant is ready. Click the microphone to start.`,
      duration: 3000,
    });
  };

  if (!hasConsent) {
    return (
      <Dialog open={showPersonaSelector} onOpenChange={setShowPersonaSelector}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Choose Your AI Assistant</DialogTitle>
            <DialogDescription>
              Select your preferred voice assistant personality to get started
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-4">
            {/* Diva Card */}
            <div
              onClick={() => handleConsentAndSelectPersona("diva")}
              className="relative p-4 border-2 border-pink-200 rounded-lg cursor-pointer hover:border-pink-500 hover:bg-pink-50 transition-all transform hover:scale-105"
            >
              <div className="mb-3">
                <h3 className="font-bold text-lg text-pink-600">👗 Diva</h3>
              </div>
              <p className="text-sm text-gray-700 mb-3">
                Fabulous, confident, and glamorous. She's got style and knows
                how to make things fabulous!
              </p>
              <Button
                size="sm"
                className="w-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600"
              >
                Choose Diva
              </Button>
            </div>

            {/* Disco Card */}
            <div
              onClick={() => handleConsentAndSelectPersona("disco")}
              className="relative p-4 border-2 border-blue-200 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all transform hover:scale-105"
            >
              <div className="mb-3">
                <h3 className="font-bold text-lg text-blue-600">🎶 Disco</h3>
              </div>
              <p className="text-sm text-gray-700 mb-3">
                Straightforward, friendly, and reliable. No fuss, just solid
                help and good vibes!
              </p>
              <Button
                size="sm"
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
              >
                Choose Disco
              </Button>
            </div>
          </div>

          <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg">
            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-700">
              Your voice assistant will have access to your microphone to listen
              to voice commands. You can change this setting later.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const personaConfig = PERSONA_CONFIG[selectedPersona];
  const statusIcon = isListening
    ? "🔴"
    : isSpeaking
      ? "🔊"
      : isProcessing
        ? "⏳"
        : error
          ? "❌"
          : "💙";

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Response Card - Show when there's feedback */}
      {(showTranscript || transcript || lastCommand?.confirmationText) && (
        <Card className="w-80 bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200 shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <span className="text-lg">{statusIcon}</span>
                {personaConfig.name}
              </CardTitle>
              <button
                onClick={() => setShowTranscript(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {transcript && (
              <div>
                <p className="text-xs font-semibold text-gray-600">You said:</p>
                <p className="text-sm text-gray-800 italic">{transcript}</p>
              </div>
            )}

            {lastCommand && (
              <div>
                <p className="text-xs font-semibold text-gray-600">Response:</p>
                <p className="text-sm text-gray-800">
                  {lastCommand.confirmationText}
                </p>
                {lastCommand.navigateTo && (
                  <p className="text-xs text-blue-600 mt-1">
                    → Navigating to {lastCommand.navigateTo}
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {isProcessing && (
              <div className="flex items-center gap-2 text-sm text-blue-600">
                <div className="animate-spin">⏳</div>
                Processing...
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Main Microphone Button - Glowing Blue Design */}
      <div className="relative group">
        {/* Glow Effect */}
        <div
          className={cn(
            "absolute inset-0 rounded-full blur-lg transition-all duration-300",
            isListening || isProcessing
              ? "bg-gradient-to-r from-blue-400 to-cyan-400 opacity-75 scale-125"
              : "bg-gradient-to-r from-blue-300 to-blue-400 opacity-50",
          )}
        />

        {/* Main Button */}
        <Button
          onClick={() => {
            toggleListening();
            setShowTranscript(true);
          }}
          className={cn(
            "relative h-16 w-16 rounded-full shadow-2xl font-bold text-white transition-all duration-200 flex items-center justify-center",
            isListening
              ? "bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 animate-pulse"
              : isProcessing
                ? "bg-gradient-to-br from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700"
                : isSpeaking
                  ? "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  : error
                    ? "bg-gradient-to-br from-red-400 to-red-500 hover:from-red-500 hover:to-red-600"
                    : "bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700",
          )}
        >
          <div className="flex flex-col items-center gap-1">
            {isListening ? (
              <MicOff className="h-6 w-6" />
            ) : isSpeaking ? (
              <Volume2 className="h-6 w-6 animate-bounce" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
            <div className="text-xs font-semibold leading-none">
              {isListening ? "Stop" : "Talk"}
            </div>
          </div>
        </Button>

        {/* Persona Badge */}
        <div
          className={cn(
            "absolute -top-2 -left-2 px-2 py-1 rounded-full text-xs font-bold text-white shadow-lg",
            selectedPersona === "diva"
              ? "bg-gradient-to-r from-pink-500 to-rose-500"
              : "bg-gradient-to-r from-blue-600 to-cyan-600",
          )}
        >
          {selectedPersona === "diva" ? "👗" : "🎶"}
        </div>

        {/* Listening Indicator Ring */}
        {isListening && (
          <div className="absolute inset-0 rounded-full border-2 border-blue-400 animate-ping opacity-75" />
        )}

        {/* Tooltip */}
        <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-gray-900 text-white text-xs px-3 py-1 rounded whitespace-nowrap">
          Click to {isListening ? "stop" : "start"} voice command
        </div>
      </div>

      {/* Change Persona Button */}
      <Button
        onClick={() => {
          localStorage.removeItem("voiceAssistantPersona");
          setShowPersonaSelector(true);
        }}
        size="sm"
        variant="outline"
        className="rounded-full shadow-lg"
      >
        Change Assistant
      </Button>
    </div>
  );
}
