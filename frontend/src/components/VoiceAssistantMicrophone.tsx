import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Loader2, Volume2, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { toast } from "@/components/ui/use-toast";

interface VoiceCommand {
  text: string;
  action: string;
  path: string;
}

export const VoiceAssistantMicrophone = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const role = (user?.unsafeMetadata?.role as string) || "homeowner";

  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Voice commands mapping for both contractors and homeowners
  const voiceCommandMap: Record<string, VoiceCommand> = {
    // Contractor commands
    "show dashboard": {
      text: "show dashboard",
      action: "Navigate to Dashboard",
      path: "/contractor-dashboard",
    },
    "my jobs": {
      text: "my jobs",
      action: "Show Active Jobs",
      path: "/contractor/jobs",
    },
    "check messages": {
      text: "check messages",
      action: "Open Messages",
      path: "/messages",
    },
    "my profile": { text: "my profile", action: "Open Profile", path: "/profile" },
    "my earnings": {
      text: "my earnings",
      action: "Show Earnings",
      path: "/contractor/earnings",
    },
    "payments": {
      text: "payments",
      action: "Show Payments",
      path: "/contractor/payments",
    },
    "complete profile": {
      text: "complete profile",
      action: "Go to Profile Setup",
      path: "/contractor/onboarding",
    },
    "settings": {
      text: "settings",
      action: "Open Settings",
      path: "/settings",
    },
    "available jobs": {
      text: "available jobs",
      action: "Browse Available Jobs",
      path: "/contractor/jobs",
    },
    "my certifications": {
      text: "my certifications",
      action: "View Certifications",
      path: "/contractor/certifications",
    },

    // Homeowner commands
    "find contractors": {
      text: "find contractors",
      action: "Find Contractors",
      path: "/matching",
    },
    "report damage": {
      text: "report damage",
      action: "Report New Damage",
      path: "/report",
    },
    "my requests": {
      text: "my requests",
      action: "View My Requests",
      path: "/requests",
    },
    "my bookings": {
      text: "my bookings",
      action: "Show My Bookings",
      path: "/bookings",
    },
    "track progress": {
      text: "track progress",
      action: "Track Service Progress",
      path: "/tracking",
    },
    "payment history": {
      text: "payment history",
      action: "View Payment History",
      path: "/payment-history",
    },

    // Common commands
    "home": { text: "home", action: "Go to Home", path: "/" },
    "go home": { text: "go home", action: "Go to Home", path: "/" },
  };

  // Process voice commands
  const processVoiceCommand = (text: string): VoiceCommand | null => {
    const lowerText = text.toLowerCase().trim();

    // Exact match
    if (voiceCommandMap[lowerText]) {
      return voiceCommandMap[lowerText];
    }

    // Fuzzy match - check if command is contained in text
    for (const [key, command] of Object.entries(voiceCommandMap)) {
      if (lowerText.includes(key)) {
        return command;
      }
    }

    return null;
  };

  // Request microphone permission
  const requestMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      return stream;
    } catch (error) {
      console.error("Microphone permission denied:", error);
      setError("Microphone permission denied. Please allow microphone access.");
      throw error;
    }
  };

  // Start listening
  const startListening = async () => {
    try {
      setError(null);
      setTranscript("");
      setIsListening(true);
      audioChunksRef.current = [];

      // Request microphone if not already granted
      if (!streamRef.current) {
        await requestMicrophonePermission();
      }

      if (!streamRef.current) {
        throw new Error("Failed to access microphone");
      }

      // Create media recorder
      mediaRecorderRef.current = new MediaRecorder(streamRef.current);

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        await sendAudioToOpenAI();
      };

      mediaRecorderRef.current.start();
      toast({
        title: "🎙️ Listening...",
        description: "Speak your command clearly",
      });
    } catch (error) {
      console.error("Error starting recorder:", error);
      setError("Failed to start recording");
      setIsListening(false);
      toast({
        title: "Error",
        description: "Failed to access microphone",
        variant: "destructive",
      });
    }
  };

  // Stop listening
  const stopListening = () => {
    if (mediaRecorderRef.current && isListening) {
      mediaRecorderRef.current.stop();
      setIsListening(false);
      setIsProcessing(true);
    }
  };

  // Send audio to OpenAI Whisper API
  const sendAudioToOpenAI = async () => {
    try {
      if (audioChunksRef.current.length === 0) {
        throw new Error("No audio recorded");
      }

      const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
      const formData = new FormData();
      formData.append("file", audioBlob, "audio.webm");
      formData.append("model", "whisper-1");

      // Get the API key from environment - should be passed from backend
      const response = await fetch("/api/ai/transcribe", {
        method: "POST",
        body: formData,
        headers: {
          Authorization: `Bearer ${await user?.getToken({ template: "supabase" })}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Transcription failed");
      }

      const data = await response.json();
      const transcribedText = data.text || data.transcript || "";
      setTranscript(transcribedText);

      // Process the command
      const command = processVoiceCommand(transcribedText);

      if (command) {
        toast({
          title: "✓ Command Recognized",
          description: `${command.action}`,
        });

        // Navigate after a short delay for user feedback
        setTimeout(() => {
          navigate(command.path);
          setIsProcessing(false);
        }, 300);
      } else {
        setError(
          `Sorry, I didn't recognize that command. You said: "${transcribedText}"`
        );
        toast({
          title: "Command not recognized",
          description: `You said: "${transcribedText}"`,
          variant: "destructive",
        });
        setIsProcessing(false);
      }
    } catch (error) {
      console.error("Error sending audio:", error);
      setError(
        error instanceof Error ? error.message : "Failed to process audio"
      );
      setIsProcessing(false);
      toast({
        title: "Error",
        description: "Failed to process your command",
        variant: "destructive",
      });
    }
  };

  // Toggle listening on/off
  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <div className="fixed bottom-8 right-8 z-40 flex flex-col items-end gap-3">
      {/* Voice Assistant Button */}
      <button
        onClick={toggleListening}
        disabled={isProcessing}
        className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 transform hover:scale-110 ${
          isListening
            ? "bg-red-500 hover:bg-red-600 animate-pulse"
            : isProcessing
              ? "bg-blue-500 hover:bg-blue-600"
              : "bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
        } disabled:opacity-50 disabled:cursor-not-allowed`}
        title={
          isListening
            ? "Click to stop listening"
            : isProcessing
              ? "Processing..."
              : "Click to start voice command"
        }
      >
        {isProcessing ? (
          <Loader2 className="w-7 h-7 text-white animate-spin" />
        ) : isListening ? (
          <>
            <Mic className="w-7 h-7 text-white" />
            <div className="absolute inset-0 rounded-full border-2 border-red-400 animate-pulse" />
          </>
        ) : (
          <Mic className="w-7 h-7 text-white" />
        )}
      </button>

      {/* Transcript Display */}
      {transcript && (
        <div className="bg-slate-900 text-white px-4 py-2 rounded-lg shadow-lg max-w-xs text-sm border border-slate-700">
          <p className="font-semibold mb-1">You said:</p>
          <p className="text-slate-200 italic">"{transcript}"</p>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-600 px-4 py-3 rounded-lg shadow-lg max-w-xs text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {/* Status Indicator */}
      {isListening && (
        <div className="text-white text-xs font-semibold flex items-center gap-2 bg-slate-800/80 px-3 py-2 rounded-full">
          <Volume2 className="w-3 h-3 animate-bounce" />
          Listening...
        </div>
      )}

      {/* Quick Commands Help */}
      {!isListening && !isProcessing && !transcript && (
        <div className="bg-slate-800/90 text-slate-200 text-xs px-3 py-2 rounded-lg shadow-lg max-w-xs border border-slate-700">
          <p className="font-semibold mb-2 text-blue-300">Quick Commands:</p>
          <ul className="space-y-1 text-slate-300">
            {role === "contractor" ? (
              <>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "Show dashboard"
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "My jobs"
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "Check messages"
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "My earnings"
                </li>
              </>
            ) : (
              <>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "Find contractors"
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "Report damage"
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "My bookings"
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400">•</span> "Check messages"
                </li>
              </>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default VoiceAssistantMicrophone;
