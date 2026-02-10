import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import {
  processVoiceCommand,
  startVoiceInput,
  speakResponse,
  getPersonaGreeting,
  ConversationMessage,
  VoiceCommand,
  Persona,
  PERSONA_CONFIG,
} from '@/services/voiceAssistantService';

interface UseVoiceAssistantOptions {
  context?: string;
  persona?: Persona;
  onNavigate?: (path: string) => void;
  onCommand?: (command: VoiceCommand) => void;
}

export function useVoiceAssistant(options: UseVoiceAssistantOptions = {}) {
  const {
    context = 'default',
    persona: defaultPersona = 'diva',
    onNavigate,
    onCommand,
  } = options;

  const navigate = useNavigate();
  const { toast } = useToast();

  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastCommand, setLastCommand] = useState<VoiceCommand | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [persona, setPersona] = useState<Persona>(defaultPersona);

  const conversationHistoryRef = useRef<ConversationMessage[]>([]);
  const stopListeningRef = useRef<(() => void) | null>(null);

  // Process the transcript with AI
  const processTranscript = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      setTranscript(text);
      setError(null);

      try {
        setIsProcessing(true);

        // Get stored persona from localStorage
        const storedPersona = (localStorage.getItem('voiceAssistantPersona') ||
          defaultPersona) as Persona;
        setPersona(storedPersona);

        // Add user message to history
        const userMessage: ConversationMessage = {
          role: 'user',
          content: text,
          timestamp: new Date(),
        };
        conversationHistoryRef.current.push(userMessage);

        // Keep history manageable (last 10 messages)
        if (conversationHistoryRef.current.length > 10) {
          conversationHistoryRef.current.shift();
        }

        // Process command with AI
        const command = await processVoiceCommand(
          text,
          context,
          conversationHistoryRef.current,
          storedPersona
        );

        setLastCommand(command);

        // Add assistant response to history
        const assistantMessage: ConversationMessage = {
          role: 'assistant',
          content: command.confirmationText,
          timestamp: new Date(),
        };
        conversationHistoryRef.current.push(assistantMessage);

        // Execute command
        executeCommand(command, storedPersona);

        // Call onCommand callback
        onCommand?.(command);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Processing failed';
        setError(errorMsg);
        console.error('Voice processing error:', err);

        // Speak error message
        speakResponse(
          `Sorry, I encountered an error: ${errorMsg}`,
          persona
        );
      } finally {
        setIsProcessing(false);
      }
    },
    [context, defaultPersona, onCommand, persona]
  );

  // Execute the command action
  const executeCommand = useCallback(
    (command: VoiceCommand, currentPersona: Persona) => {
      setIsSpeaking(true);

      // Speak the response
      speakResponse(command.confirmationText, currentPersona);

      // Handle navigation
      if (command.navigateTo) {
        setTimeout(() => {
          navigate(command.navigateTo || '/dashboard');
          onNavigate?.(command.navigateTo || '/dashboard');
        }, 1000);
      }

      // Handle other actions
      switch (command.action) {
        case 'navigate':
          if (command.navigateTo) {
            setTimeout(() => {
              navigate(command.navigateTo || '/dashboard');
              onNavigate?.(command.navigateTo || '/dashboard');
            }, 1000);
          }
          break;

        case 'report_damage':
          toast({
            title: 'Starting Damage Report',
            description: 'Opening the damage report form...',
          });
          setTimeout(() => {
            navigate('/report');
            onNavigate?.('/report');
          }, 500);
          break;

        case 'find_contractors':
          toast({
            title: 'Finding Contractors',
            description: 'Searching for qualified contractors near you...',
          });
          setTimeout(() => {
            navigate('/matching');
            onNavigate?.('/matching');
          }, 500);
          break;

        case 'view_booking':
          toast({
            title: 'Loading Bookings',
            description: 'Retrieving your booking information...',
          });
          setTimeout(() => {
            navigate('/bookings');
            onNavigate?.('/bookings');
          }, 500);
          break;

        case 'accept_job':
          if (command.parameters.jobId) {
            toast({
              title: 'Job Accepted',
              description: `Successfully accepted job #${command.parameters.jobId}`,
            });
          }
          break;

        case 'send_quote':
          if (command.parameters.amount) {
            toast({
              title: 'Quote Sent',
              description: `Quote for R${command.parameters.amount} has been sent`,
            });
          }
          break;

        case 'help':
          toast({
            title: 'Voice Commands Help',
            description:
              'Say "report damage", "find contractors", "view bookings", "accept job", or "send quote"',
            duration: 5000,
          });
          break;

        default:
          break;
      }

      // Reset speaking state after a delay
      setTimeout(() => {
        setIsSpeaking(false);
      }, 2000);
    },
    [navigate, onNavigate, toast]
  );

  // Start listening to voice input
  const startListening = useCallback(() => {
    if (isListening) return;

    setIsListening(true);
    setTranscript('');
    setError(null);
    setLastCommand(null);

    // Greet user
    const storedPersona = (localStorage.getItem('voiceAssistantPersona') ||
      defaultPersona) as Persona;
    setPersona(storedPersona);
    speakResponse(getPersonaGreeting(storedPersona), storedPersona);

    // Start voice input
    stopListeningRef.current = startVoiceInput({
      onStart: () => {
        console.log('Voice input started');
      },
      onResult: (currentTranscript: string, isFinal: boolean) => {
        setTranscript(currentTranscript);

        if (isFinal) {
          processTranscript(currentTranscript);
        }
      },
      onError: (errorMsg: string) => {
        setError(errorMsg);
        setIsListening(false);
        speakResponse(`Error: ${errorMsg}`, storedPersona);
        console.error('Voice input error:', errorMsg);
      },
      onEnd: () => {
        setIsListening(false);
        console.log('Voice input ended');
      },
    });
  }, [isListening, processTranscript, defaultPersona]);

  // Stop listening
  const stopListening = useCallback(() => {
    if (stopListeningRef.current) {
      stopListeningRef.current();
      stopListeningRef.current = null;
    }
    setIsListening(false);
  }, []);

  // Toggle listening on/off
  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    isListening,
    isProcessing,
    isSpeaking,
    transcript,
    lastCommand,
    error,
    persona,
    startListening,
    stopListening,
    toggleListening,
    processTranscript,
    setPersona,
  };
}
