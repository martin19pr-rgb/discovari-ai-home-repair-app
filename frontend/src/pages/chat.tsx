import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth, useUser } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Send,
  Upload,
  Loader2,
  Clock,
  AlertCircle,
  CheckCircle,
  Image as ImageIcon,
  ArrowLeft,
  MessageSquare,
} from "lucide-react";

interface Message {
  id: string;
  message_text?: string;
  message_type: "text" | "image" | "file" | "system";
  sender: {
    id: string;
    name: string;
  };
  ai_analysis?: {
    category: string;
    urgency: "low" | "medium" | "high" | "critical";
    actionItems: string[];
    summary: string;
  };
  attachments?: Array<{
    file_url: string;
    file_name: string;
    file_type: string;
  }>;
  created_at: string;
  is_read: boolean;
}

interface Conversation {
  id: string;
  booking_id: string;
  subject: string;
  homeowner_id: string;
  contractor_id: string;
  status: string;
}

export default function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { user: clerkUser } = useUser();
  const navigate = useNavigate();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Auto-scroll to latest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load messages
  useEffect(() => {
    if (conversationId && clerkUser) {
      loadMessages();
      const interval = setInterval(loadMessages, 2000); // Poll every 2 seconds
      return () => clearInterval(interval);
    }
  }, [conversationId, clerkUser]);

  const loadMessages = async () => {
    try {
      const token = await clerkUser?.getToken();
      const response = await fetch(
        `/api/chat/conversations/${conversationId}/messages`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error loading messages:", error);
      toast({ title: "Error", description: "Failed to load messages" });
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!messageText.trim() && !selectedFile) {
      return;
    }

    setIsSending(true);

    try {
      const formData = new FormData();
      formData.append("message", messageText);
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      const token = await clerkUser?.getToken();
      const response = await fetch(
        `/api/chat/conversations/${conversationId}/messages`,
        {
          method: "POST",
          body: formData,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        const data = await response.json();

        // Add message immediately for better UX
        setMessages((prev) => [
          ...prev,
          {
            ...data.message,
            sender: {
              id: clerkUser?.id || "",
              name: clerkUser?.fullName || "",
            },
          },
        ]);
        setMessageText("");
        setSelectedFile(null);

        // Show AI analysis if available
        if (data.aiAnalysis) {
          toast({
            title: "AI Analysis Complete",
            description: `Category: ${data.aiAnalysis.category} | Urgency: ${data.aiAnalysis.urgency}`,
          });
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({ title: "Error", description: "Failed to send message" });
    } finally {
      setIsSending(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: "Error", description: "File size must be under 10MB" });
        return;
      }
      setSelectedFile(file);
    }
  };

  const getUrgencyColor = (urgency: "low" | "medium" | "high" | "critical") => {
    const colors = {
      low: "bg-green-100 text-green-800",
      medium: "bg-yellow-100 text-yellow-800",
      high: "bg-orange-100 text-orange-800",
      critical: "bg-red-100 text-red-800",
    };
    return colors[urgency];
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b p-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Chat</h1>
              <p className="text-gray-600 text-sm">
                {conversation?.subject || "Conversation"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 max-w-4xl w-full mx-auto space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="h-10 w-10 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.sender.id === clerkUser?.id
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
                  message.sender.id === clerkUser?.id
                    ? "bg-blue-500 text-white"
                    : "bg-white border border-gray-200"
                }`}
              >
                <p className="text-sm font-semibold mb-1">
                  {message.sender.name}
                </p>

                {/* Message Text */}
                {message.message_text && (
                  <p className="break-words">{message.message_text}</p>
                )}

                {/* Attachments */}
                {message.attachments &&
                  message.attachments.map((att, idx) => (
                    <div key={idx} className="mt-2">
                      {att.file_type.startsWith("image/") ? (
                        <img
                          src={att.file_url}
                          alt={att.file_name}
                          className="rounded max-w-xs"
                        />
                      ) : (
                        <a
                          href={att.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:underline flex items-center gap-2"
                        >
                          <Upload className="h-4 w-4" />
                          {att.file_name}
                        </a>
                      )}
                    </div>
                  ))}

                {/* AI Analysis Badge */}
                {message.ai_analysis && (
                  <div className="mt-3 p-2 bg-opacity-20 bg-gray-100 rounded space-y-1">
                    <div className="flex gap-2 flex-wrap">
                      <Badge
                        className={getUrgencyColor(message.ai_analysis.urgency)}
                      >
                        {message.ai_analysis.urgency.toUpperCase()}
                      </Badge>
                      <span className="text-xs font-medium bg-gray-200 text-gray-700 px-2 py-1 rounded">
                        {message.ai_analysis.category}
                      </span>
                    </div>
                    <p className="text-xs italic">
                      {message.ai_analysis.summary}
                    </p>
                    {message.ai_analysis.actionItems && (
                      <ul className="text-xs mt-2 space-y-1">
                        {message.ai_analysis.actionItems
                          .slice(0, 3)
                          .map((item, i) => (
                            <li key={i} className="flex gap-1">
                              <CheckCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
                              {item}
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                )}

                <p className="text-xs mt-2 opacity-70">
                  {new Date(message.created_at).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-white border-t p-4">
        <div className="max-w-4xl mx-auto">
          {selectedFile && (
            <div className="mb-3 flex items-center gap-2 text-sm bg-blue-50 p-2 rounded">
              <ImageIcon className="h-4 w-4" />
              <span className="flex-1">{selectedFile.name}</span>
              <button
                onClick={() => setSelectedFile(null)}
                className="ml-auto text-red-500 hover:text-red-700"
              >
                ✕
              </button>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              type="text"
              placeholder="Type your message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              disabled={isSending}
              className="flex-1"
            />

            <div className="relative">
              <input
                type="file"
                onChange={handleFileSelect}
                className="absolute inset-0 opacity-0 cursor-pointer"
                accept="image/*,.pdf,.doc,.docx"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isSending}
              >
                <Upload className="h-4 w-4" />
              </Button>
            </div>

            <Button
              type="submit"
              disabled={isSending || (!messageText.trim() && !selectedFile)}
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
