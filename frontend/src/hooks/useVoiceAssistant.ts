import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import homeownerApi from "@/api/homeowner";

// Type definitions for Web Speech API
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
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

interface WebSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: ((this: WebSpeechRecognition, ev: Event) => unknown) | null;
  onresult:
    | ((this: WebSpeechRecognition, ev: SpeechRecognitionEvent) => unknown)
    | null;
  onerror:
    | ((this: WebSpeechRecognition, ev: SpeechRecognitionErrorEvent) => unknown)
    | null;
  onend: ((this: WebSpeechRecognition, ev: Event) => unknown) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface VoiceAssistantConfig {
  autoStart?: boolean;
  wakeWord?: string;
  language?: string;
  onTranscript?: (text: string) => void;
  onResponse?: (text: string) => void;
  enableGroq?: boolean;
  groqApiKey?: string;
}

interface AssistantState {
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  transcript: string;
  response: string;
  lastIntent?: string;
  isInitialized: boolean;
  hasConsent: boolean;
}

interface GroqAnalysisResult {
  intent: string;
  action?: string;
  response: string;
  metadata?: Record<string, unknown>;
}

export const useVoiceAssistant = (config: VoiceAssistantConfig = {}) => {
  const navigate = useNavigate();
  const {
    autoStart = false,
    wakeWord = "hey discovari",
    language = "en-US",
    onTranscript,
    onResponse,
    enableGroq = true,
  } = config;

  const [state, setState] = useState<AssistantState>({
    isListening: false,
    isProcessing: false,
    isSpeaking: false,
    transcript: "",
    response: "",
    isInitialized: false,
    hasConsent: false,
  });

  const recognitionRef = useRef<WebSpeechRecognition | null>(null);
  const synthesizerRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize speech recognition
  useEffect(() => {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      console.warn("Speech Recognition not supported in this browser");
      setState((prev) => ({ ...prev, isInitialized: true }));
      return;
    }

    recognitionRef.current = new SpeechRecognitionAPI();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = language;

    recognitionRef.current.onstart = () => {
      setState((prev) => ({ ...prev, isListening: true }));
    };

    recognitionRef.current.onend = () => {
      setState((prev) => ({ ...prev, isListening: false }));
    };

    setState((prev) => ({ ...prev, isInitialized: true }));

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (recognitionTimeoutRef.current) {
        clearTimeout(recognitionTimeoutRef.current);
      }
    };
  }, [language]);

  // Text-to-speech
  const speak = useCallback(
    (text: string) => {
      if (!("speechSynthesis" in window)) {
        console.warn("Speech Synthesis not supported");
        return;
      }

      window.speechSynthesis.cancel();

      synthesizerRef.current = new SpeechSynthesisUtterance(text);
      synthesizerRef.current.rate = 0.95; // Slightly slower for clarity
      synthesizerRef.current.pitch = 1;
      synthesizerRef.current.volume = 1;
      synthesizerRef.current.lang = language;

      // Use en-ZA if available, otherwise en-US
      const voices = window.speechSynthesis.getVoices();
      const zaVoice = voices.find(
        (v) => v.lang.includes("en-ZA") || v.lang.includes("en-AU"),
      );
      if (zaVoice) {
        synthesizerRef.current.voice = zaVoice;
      }

      synthesizerRef.current.onstart = () => {
        setState((prev) => ({ ...prev, isSpeaking: true }));
      };

      synthesizerRef.current.onend = () => {
        setState((prev) => ({ ...prev, isSpeaking: false }));
      };

      window.speechSynthesis.speak(synthesizerRef.current);
    },
    [language],
  );

  // Analyze transcript with Groq
  const analyzeWithGroq = useCallback(
    async (transcript: string): Promise<GroqAnalysisResult> => {
      try {
        if (!enableGroq) {
          return {
            intent: "unknown",
            response: "Processing your request...",
            action: undefined,
          };
        }

        const response = await homeownerApi.voice.analyzeVoiceInput(transcript);

        if (response && typeof response === "object") {
          return {
            intent:
              ((response as Record<string, unknown>).intent as string) ||
              "unknown",
            action: (response as Record<string, unknown>).action as
              | string
              | undefined,
            response:
              ((response as Record<string, unknown>).response as string) ||
              "I understood that. Let me help you with that.",
            metadata: response,
          };
        }

        return {
          intent: "unknown",
          response: "I understood that. Please tell me more.",
        };
      } catch (error) {
        console.error("Groq analysis failed:", error);
        return {
          intent: "error",
          response: "I had trouble processing that. Could you say it again?",
        };
      }
    },
    [enableGroq],
  );

  // Execute voice-driven actions (navigation, form submission, etc.)
  const executeVoiceAction = useCallback(
    (action: string) => {
      const actionLower = action.toLowerCase();

      if (actionLower.includes("find contractor")) {
        navigate("/matching");
      } else if (
        actionLower.includes("book") ||
        actionLower.includes("booking")
      ) {
        navigate("/booking");
      } else if (actionLower.includes("insurance")) {
        navigate("/insurance");
      } else if (actionLower.includes("track")) {
        navigate("/tracking");
      } else if (
        actionLower.includes("damage") ||
        actionLower.includes("report")
      ) {
        navigate("/report");
      } else if (actionLower.includes("help")) {
        // Show help dialog or guidance
      } else if (actionLower.includes("home")) {
        navigate("/");
      }
    },
    [navigate],
  );

  // Process transcript and execute voice commands
  const processTranscript = useCallback(
    async (transcript: string) => {
      if (!transcript.trim()) return;

      setState((prev) => ({ ...prev, isProcessing: true, transcript }));
      onTranscript?.(transcript);

      try {
        const analysis = await analyzeWithGroq(transcript);

        setState((prev) => ({
          ...prev,
          response: analysis.response,
          lastIntent: analysis.intent,
        }));

        // Execute navigation actions based on intent
        if (analysis.action) {
          executeVoiceAction(analysis.action);
        }

        // Speak the response
        speak(analysis.response);
        onResponse?.(analysis.response);
      } finally {
        setState((prev) => ({ ...prev, isProcessing: false }));
      }
    },
    [analyzeWithGroq, speak, onTranscript, onResponse, executeVoiceAction],
  );

  // Stop listening and process
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    if (recognitionTimeoutRef.current) {
      clearTimeout(recognitionTimeoutRef.current);
    }

    // Process final transcript
    if (state.transcript.trim()) {
      processTranscript(state.transcript);
    }
  }, [state.transcript, processTranscript]);

  // Start listening
  const startListening = useCallback(async () => {
    if (!state.hasConsent) {
      console.warn("User has not granted voice permission");
      return;
    }

    if (!recognitionRef.current) {
      console.warn("Speech Recognition not available");
      return;
    }

    try {
      setState((prev) => ({ ...prev, transcript: "", response: "" }));
      recognitionRef.current.start();

      // Auto-stop after 30 seconds of inactivity
      if (recognitionTimeoutRef.current) {
        clearTimeout(recognitionTimeoutRef.current);
      }

      recognitionTimeoutRef.current = window.setTimeout(() => {
        if (recognitionRef.current) {
          recognitionRef.current.stop();
        }
      }, 30000) as unknown as NodeJS.Timeout;
    } catch (error) {
      console.error("Failed to start listening:", error);
    }
  }, [state.hasConsent]);

  // Toggle listening state
  const toggleListening = useCallback(() => {
    if (state.isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (recognitionTimeoutRef.current) {
        clearTimeout(recognitionTimeoutRef.current);
      }
      setState((prev) => ({ ...prev, isListening: false }));
    } else {
      startListening();
    }
  }, [state.isListening, startListening]);

  // Greet user
  const greetUser = useCallback(() => {
    const greeting =
      "Hi, I'm Discovari. Tell me what's wrong with your property, or say 'find a contractor' to get started.";
    speak(greeting);
  }, [speak]);

  // Request consent
  const requestConsent = useCallback(() => {
    setState((prev) => ({ ...prev, hasConsent: true }));
    localStorage.setItem("voiceAssistantConsent", "granted");

    if (autoStart) {
      setTimeout(() => {
        greetUser();
        startListening();
      }, 500);
    }
  }, [autoStart, greetUser, startListening]);

  // Set up speech recognition result handler
  useEffect(() => {
    if (!recognitionRef.current) return;

    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";

      const startIndex =
        (event as unknown as { resultIndex?: number }).resultIndex || 0;

      for (let i = startIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          final += transcript + " ";
        } else {
          interim += transcript;
        }
      }

      const fullTranscript = final || interim;
      setState((prev) => ({ ...prev, transcript: fullTranscript }));

      // Process on final result
      if (final.trim()) {
        processTranscript(final.trim());
      }
    };

    recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error("Speech recognition error:", event.error);
      setState((prev) => ({ ...prev, isListening: false }));
    };
  }, [processTranscript]);

  // Check for existing consent on mount
  useEffect(() => {
    const hasConsent = localStorage.getItem("voiceAssistantConsent");
    if (hasConsent === "granted") {
      setState((prev) => ({ ...prev, hasConsent: true }));

      if (autoStart) {
        setTimeout(() => {
          greetUser();
          startListening();
        }, 1000);
      }
    }
  }, [autoStart, greetUser, startListening]);

  return {
    state,
    toggleListening,
    startListening,
    stopListening,
    speak,
    greetUser,
    requestConsent,
    processTranscript,
    executeVoiceAction,
  };
};
