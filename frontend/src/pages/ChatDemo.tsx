import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChatInterface } from "@/components/ChatInterface";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Users, Settings, PlayCircle } from "lucide-react";

export default function ChatDemo() {
  const [activeDemo, setActiveDemo] = useState<
    "plumbing" | "electrical" | "general"
  >("plumbing");

  const demoScenarios = {
    plumbing: {
      title: "Plumbing Emergency",
      description: "Property owner with leaking pipe needs urgent repair",
      icon: "💧",
    },
    electrical: {
      title: "Electrical Issue",
      description: "Faulty wiring problem requiring professional assessment",
      icon: "⚡",
    },
    general: {
      title: "General Maintenance",
      description: "Multiple repair needs for property renovation",
      icon: "🔧",
    },
  };

  return (
    <div className="container mx-auto max-w-6xl py-8 px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-4">
          Contractor-Owner Chat Simulation
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Experience realistic conversations between property owners and
          contractors. Watch how quotes are discussed, appointments are
          scheduled, and work is confirmed.
        </p>
      </div>

      <Tabs
        value={activeDemo}
        onValueChange={(value) =>
          setActiveDemo(value as "plumbing" | "electrical" | "general")
        }
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="plumbing" className="flex items-center gap-2">
            <span>{demoScenarios.plumbing.icon}</span>
            Plumbing
          </TabsTrigger>
          <TabsTrigger value="electrical" className="flex items-center gap-2">
            <span>{demoScenarios.electrical.icon}</span>
            Electrical
          </TabsTrigger>
          <TabsTrigger value="general" className="flex items-center gap-2">
            <span>{demoScenarios.general.icon}</span>
            General
          </TabsTrigger>
        </TabsList>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Chat Interface */}
          <div className="lg:col-span-2">
            <Card className="h-[700px]">
              <CardContent className="p-0 h-full">
                <ChatInterface />
              </CardContent>
            </Card>
          </div>

          {/* Scenario Info & Controls */}
          <div className="space-y-6">
            {/* Current Scenario */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-2xl">
                    {demoScenarios[activeDemo].icon}
                  </span>
                  {demoScenarios[activeDemo].title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  {demoScenarios[activeDemo].description}
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Status:</span>
                    <Badge variant="outline">In Progress</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Response Time:</span>
                    <span className="text-sm text-muted-foreground">
                      &lt; 1 min
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Chat Features */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Chat Features
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Real-time messaging</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Quote generation</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Appointment scheduling</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Status tracking</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Quick actions</span>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions Guide */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PlayCircle className="h-5 w-5" />
                  Try These Messages
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-xs space-y-1">
                  <div className="p-2 bg-muted rounded text-xs">
                    "That sounds reasonable. Please book the 2-4 PM slot."
                  </div>
                  <div className="p-2 bg-muted rounded text-xs">
                    "Is there any chance you could come earlier? This is
                    urgent."
                  </div>
                  <div className="p-2 bg-muted rounded text-xs">
                    "How long have you been doing plumbing work?"
                  </div>
                  <div className="p-2 bg-muted rounded text-xs">
                    "What's your address so I can add it to my GPS?"
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contractor Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Contractor Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Rating</span>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-medium">4.8</span>
                    <span className="text-xs text-muted-foreground">
                      (127 reviews)
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Experience</span>
                  <span className="text-sm font-medium">10+ years</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Jobs Completed</span>
                  <span className="text-sm font-medium">500+</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Response Rate</span>
                  <span className="text-sm font-medium">98%</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Tabs>

      {/* Instructions */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>How to Use the Chat Simulation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">🏠 As a Property Owner:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Describe your repair issue clearly</li>
                <li>• Ask about pricing and timing</li>
                <li>• Request quotes and appointments</li>
                <li>• Confirm details before scheduling</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">🔧 As a Contractor:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Ask clarifying questions about the issue</li>
                <li>• Provide realistic time and cost estimates</li>
                <li>• Offer appointment options</li>
                <li>• Confirm availability and logistics</li>
              </ul>
            </div>
          </div>
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-sm">
              <strong>💡 Tip:</strong> The chat simulation uses AI to generate
              contextual responses. Try different scenarios and watch how the
              conversation flows naturally!
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
