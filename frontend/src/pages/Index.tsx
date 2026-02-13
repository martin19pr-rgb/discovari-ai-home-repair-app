import { useEffect } from "react";
import { useUser, SignedIn } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import HeroSection from "@/components/landing/HeroSection";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import ServicesSection from "@/components/landing/ServicesSection";
import WhyChooseUsSection from "@/components/landing/WhyChooseUsSection";
import TestimonialsSection from "@/components/landing/TestimonialsSection";
import FAQSection from "@/components/landing/FAQSection";
import ContactSection from "@/components/landing/ContactSection";
import Footer from "@/components/landing/Footer";
import VoiceAssistant from "@/components/VoiceAssistant";

const Index = () => {
  const { user, isLoaded } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoaded && user && user.unsafeMetadata?.profileComplete) {
      const role = (user.unsafeMetadata?.role as string) || 'homeowner';
      navigate("/dashboard");
    }
  }, [user, isLoaded, navigate]);

  const handleVoiceCommand = (command: string, transcript: string) => {
    const lower = transcript.toLowerCase();
    if (lower.includes("damage") || lower.includes("report")) {
      navigate("/report");
    } else if (lower.includes("contractor") || lower.includes("find")) {
      navigate("/matching");
    } else if (lower.includes("booking") || lower.includes("track")) {
      navigate("/bookings");
    } else if (lower.includes("payment") || lower.includes("pay")) {
      navigate("/payment-history");
    } else if (lower.includes("message") || lower.includes("chat")) {
      navigate("/messages");
    }
  };

  return (
    <div className="min-h-screen w-full bg-background">
      <main className="overflow-x-hidden">
        <HeroSection />
        <HowItWorksSection />
        <ServicesSection />
        <WhyChooseUsSection />
        <TestimonialsSection />
        <FAQSection />

        {/* Voice Assistant for Signed In Users */}
        <SignedIn>
          <section className="py-12 bg-muted/50">
            <div className="container mx-auto px-4 lg:px-8">
              <div className="max-w-md mx-auto">
                <VoiceAssistant onCommand={handleVoiceCommand} />
              </div>
            </div>
          </section>
        </SignedIn>

        <ContactSection />
        <Footer />
      </main>
    </div>
  );
};

export default Index;
