import { useState, useEffect } from "react";
import { useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, MessageCircle, Search, Plus, Clock } from "lucide-react";

interface ConversationListItem {
  id: string;
  subject: string;
  homeowner: { name: string };
  contractor: { name: string };
  last_message_at: string;
  status: "active" | "closed" | "archived";
  unreadCount?: number;
}

interface UserRole {
  role: "homeowner" | "contractor";
}

export default function ChatConversationsList() {
  const { user: clerkUser } = useUser();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [conversations, setConversations] = useState<ConversationListItem[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [userRole, setUserRole] = useState<"homeowner" | "contractor" | null>(
    null,
  );

  useEffect(() => {
    if (clerkUser) {
      loadConversations();
      const interval = setInterval(loadConversations, 5000);
      return () => clearInterval(interval);
    }
  }, [clerkUser]);

  const loadConversations = async () => {
    try {
      const token = await clerkUser?.getToken();
      const response = await fetch("/api/chat/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setConversations(data.conversations || []);
      }
    } catch (error) {
      console.error("Error loading conversations:", error);
      toast({ title: "Error", description: "Failed to load conversations" });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.homeowner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.contractor.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const openConversation = (conversationId: string) => {
    navigate(`/chat/${conversationId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Messages</h1>
            <Button
              onClick={() => navigate("/homeowner-dashboard")}
              variant="outline"
            >
              Back
            </Button>
          </div>

          {/* Search */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="space-y-4">
          {filteredConversations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <MessageCircle className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 mb-4">
                  {searchTerm
                    ? "No conversations match your search"
                    : "No conversations yet"}
                </p>
                <Button onClick={() => navigate("/damage/report")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Start a Conversation
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredConversations.map((conversation) => (
              <Card
                key={conversation.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => openConversation(conversation.id)}
              >
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">
                        {conversation.subject}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {conversation.homeowner.name} ↔️{" "}
                        {conversation.contractor.name}
                      </p>
                    </div>
                    <Badge
                      variant={
                        conversation.status === "active" ? "default" : "outline"
                      }
                    >
                      {conversation.status}
                    </Badge>
                  </div>

                  {/* Last message time */}
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-3">
                    <Clock className="h-3 w-3" />
                    <span>
                      {conversation.last_message_at
                        ? new Date(
                            conversation.last_message_at,
                          ).toLocaleDateString()
                        : "No messages"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
