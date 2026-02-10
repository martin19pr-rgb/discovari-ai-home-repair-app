import React, { useState, useEffect } from "react";
import { useUser } from "@clerk/clerk-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  X,
  Zap,
  Shield,
  Brain,
  Users,
  Calendar,
  AlertCircle,
  Mic,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface Service {
  icon: React.ReactNode;
  title: string;
  description: string;
  automation: string;
  color: string;
}

const SERVICES: Service[] = [
  {
    icon: <Zap className="w-5 h-5" />,
    title: "Instant Damage Analysis",
    description:
      "Upload a photo of damage and get instant AI-powered diagnosis",
    automation:
      "🤖 Automatically classifies severity, estimates costs, recommends specialists",
    color: "from-orange-500 to-red-500",
  },
  {
    icon: <Users className="w-5 h-5" />,
    title: "AI Contractor Matching",
    description: "Get matched with the perfect contractor for your needs",
    automation:
      "🤖 Automatically scores contractors by location, expertise, rating & availability",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: <Calendar className="w-5 h-5" />,
    title: "Auto-Booking",
    description: "Schedule appointments instantly without back-and-forth",
    automation:
      "🤖 Automatically books available time slots, sends confirmations",
    color: "from-green-500 to-emerald-500",
  },
  {
    icon: <Shield className="w-5 h-5" />,
    title: "Warranty & Insurance",
    description: "Protect your repairs with flexible coverage options",
    automation:
      "🤖 Automatically applies to bookings, processes claims instantly",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: <AlertCircle className="w-5 h-5" />,
    title: "Predictive Maintenance",
    description: "Get alerts before problems become emergencies",
    automation:
      "🤖 Automatically analyzes your history, sends personalized warnings",
    color: "from-yellow-500 to-orange-500",
  },
  {
    icon: <Mic className="w-5 h-5" />,
    title: "Voice Commands",
    description: "Control everything with simple voice commands like Siri",
    automation:
      '🤖 Say "Scan damage and book contractor" - automation does the rest',
    color: "from-indigo-500 to-blue-500",
  },
];

export const AIAssistantGreeting: React.FC = () => {
  const { user } = useUser();
  const { toast } = useToast();
  const [isVisible, setIsVisible] = useState(false);
  const [currentServiceIndex, setCurrentServiceIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  // Check if user has seen greeting before
  useEffect(() => {
    if (user) {
      const hasSeenGreeting = localStorage.getItem(`greeting_${user.id}`);
      if (!hasSeenGreeting) {
        setIsVisible(true);
        localStorage.setItem(`greeting_${user.id}`, "true");
      }
    }
  }, [user]);

  const handleClose = () => {
    setIsVisible(false);
  };

  const handleNext = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentServiceIndex((prev) => (prev + 1) % SERVICES.length);
      setIsAnimating(false);
    }, 300);
  };

  const handlePrevious = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentServiceIndex(
        (prev) => (prev - 1 + SERVICES.length) % SERVICES.length,
      );
      setIsAnimating(false);
    }, 300);
  };

  const handleLearnMore = (serviceName: string) => {
    toast({
      title: "Coming Soon! 🚀",
      description: `${serviceName} will be featured in your first workflow.`,
    });
  };

  if (!isVisible) return null;

  const currentService = SERVICES[currentServiceIndex];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
      <div className="max-w-2xl w-full animate-in zoom-in-95">
        {/* Main Greeting Card */}
        <Card className="border-2 border-primary/20 shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5 relative pb-6">
            {/* Close Button */}
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-2 hover:bg-gray-200 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>

            <div className="space-y-2 pr-8">
              <CardTitle className="text-3xl bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Welcome to Discovari AI! 🎉
              </CardTitle>
              <CardDescription className="text-base">
                Hi {user?.firstName || "there"}! Your AI-powered home repair
                assistant is ready.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            {/* Main Message */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-gray-700 leading-relaxed">
                <span className="font-semibold text-primary">
                  From the moment you sign in,
                </span>{" "}
                we automatically handle everything for you:
              </p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">✓</span>
                  <span>Damage analysis and diagnosis</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">✓</span>
                  <span>Finding the best contractors for you</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">✓</span>
                  <span>Scheduling appointments automatically</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">✓</span>
                  <span>Protecting your repairs with insurance & warranty</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">✓</span>
                  <span>Predicting maintenance issues before they happen</span>
                </li>
              </ul>
            </div>

            {/* Service Showcase */}
            <div className="space-y-4">
              <p className="text-sm font-semibold text-gray-700">
                Here's what we can automate for you:
              </p>

              {/* Service Card with Animation */}
              <div
                className={`transition-all duration-300 transform ${
                  isAnimating ? "opacity-0 scale-95" : "opacity-100 scale-100"
                }`}
              >
                <div
                  className={`bg-gradient-to-br ${currentService.color} p-1 rounded-lg`}
                >
                  <Card className="bg-white">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-gray-100 rounded-lg text-gray-700">
                            {currentService.icon}
                          </div>
                          <div>
                            <CardTitle className="text-lg">
                              {currentService.title}
                            </CardTitle>
                            <CardDescription>
                              {currentService.description}
                            </CardDescription>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-3 rounded-lg border-l-4 border-yellow-400">
                        <p className="text-sm font-semibold text-yellow-900">
                          {currentService.automation}
                        </p>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleLearnMore(currentService.title)}
                        className="w-full"
                      >
                        Learn More →
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Service Navigation */}
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevious}
                  disabled={isAnimating}
                  className="flex-1"
                >
                  ← Previous
                </Button>

                {/* Dots Indicator */}
                <div className="flex gap-2 justify-center flex-1">
                  {SERVICES.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setIsAnimating(true);
                        setTimeout(() => {
                          setCurrentServiceIndex(idx);
                          setIsAnimating(false);
                        }, 300);
                      }}
                      className={`w-2 h-2 rounded-full transition-all ${
                        idx === currentServiceIndex
                          ? "bg-primary w-6"
                          : "bg-gray-300 hover:bg-gray-400"
                      }`}
                    />
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNext}
                  disabled={isAnimating}
                  className="flex-1"
                >
                  Next →
                </Button>
              </div>

              <p className="text-xs text-center text-gray-500">
                {currentServiceIndex + 1} of {SERVICES.length}
              </p>
            </div>

            {/* Service Grid Overview */}
            <div className="grid grid-cols-2 gap-2">
              {SERVICES.map((service, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setIsAnimating(true);
                    setTimeout(() => {
                      setCurrentServiceIndex(idx);
                      setIsAnimating(false);
                    }, 300);
                  }}
                  className={`p-3 rounded-lg text-left transition-all text-sm font-medium border-2 ${
                    idx === currentServiceIndex
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-gray-200 text-gray-700 hover:border-primary/50 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {service.icon}
                    <span>{service.title}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Call to Action */}
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-4 rounded-lg border border-primary/20">
              <p className="text-sm text-gray-700 mb-3">
                <span className="font-semibold">
                  Ready to experience automation?
                </span>{" "}
                Continue to your dashboard and we'll guide you through your
                first automated repair workflow.
              </p>
              <Button onClick={handleClose} className="w-full">
                Get Started →
              </Button>
            </div>

            {/* Tip */}
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-xs text-blue-900">
              <p>
                <span className="font-semibold">💡 Pro Tip:</span> Try saying
                "Hey, analyze my damage" to use voice commands!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AIAssistantGreeting;
