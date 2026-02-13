import { motion } from "framer-motion";
import { ArrowRight, Briefcase, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignUpButton, SignInButton } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import BlueprintGrid from "./BlueprintGrid";

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-[90vh] overflow-hidden">
      {/* Blueprint background */}
      <BlueprintGrid />

      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background/95 to-background" />
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-accent/5" />

      {/* Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-8">
          {/* Left column - Text content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="flex flex-col justify-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-1.5 text-sm text-primary"
            >
              <Shield className="h-4 w-4" />
              <span>AI-Powered Home Repairs</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mb-6 text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Your Home Repairs,{" "}
              <span className="relative">
                <span className="relative z-10 bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
                  Reimagined
                </span>
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ delay: 0.8, duration: 0.6 }}
                  className="absolute bottom-2 left-0 h-3 bg-primary/10"
                />
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mb-8 max-w-xl text-lg text-muted-foreground"
            >
              Connect with vetted contractors in South Africa through our
              AI-powered platform. From diagnosis to booking—powered by voice AI
              and smart matching.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-col gap-4 sm:flex-row"
            >
              <SignUpButton mode="modal" fallbackRedirectUrl="/homeowner-dashboard">
                <Button
                  size="lg"
                  className="group relative overflow-hidden bg-primary px-8 text-primary-foreground hover:bg-primary/90"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Get Started (Homeowner)
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Button>
              </SignUpButton>

              <Button
                variant="outline"
                size="lg"
                className="group border-primary/30 px-8 hover:bg-primary/5"
                onClick={() => navigate("/contractor-signup")}
              >
                <Briefcase className="mr-2 h-4 w-4" />
                Contractor Sign Up
              </Button>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-12 grid grid-cols-3 gap-6 border-t border-border/40 pt-8"
            >
              {[
                { value: "50+", label: "Contractors" },
                { value: "10+", label: "Repairs Done" },
                { value: "4.9★", label: "Avg Rating" },
              ].map((stat, i) => (
                <div key={i} className="text-center sm:text-left">
                  <div className="text-2xl font-bold text-foreground sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {stat.label}
                  </div>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right column - Visual element */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative hidden lg:flex lg:items-center lg:justify-center"
          >
            {/* House blueprint visualization */}
            <div className="relative aspect-square w-full max-w-lg">
              {/* Outer ring */}
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: 360 }}
                transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full border border-dashed border-primary/20"
              />

              {/* Middle ring */}
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: -360 }}
                transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
                className="absolute inset-8 rounded-full border border-primary/30"
              />

              {/* Inner glow */}
              <div className="absolute inset-16 rounded-full bg-gradient-to-br from-primary/20 via-primary/5 to-transparent blur-2xl" />

              {/* Center content */}
              <div className="absolute inset-20 flex items-center justify-center rounded-full border border-primary/40 bg-background/50 backdrop-blur-sm">
                <div className="text-center">
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="mb-2 text-5xl"
                  >
                    🏠
                  </motion.div>
                  <p className="text-sm font-medium text-primary">
                    AI Diagnosis
                  </p>
                  <p className="text-xs text-muted-foreground">Speak or Scan</p>
                </div>
              </div>

              {/* Floating elements */}
              {[
                { icon: "🔧", label: "Plumbing", delay: 0 },
                { icon: "⚡", label: "Electrical", delay: 0.5 },
                { icon: "🏗️", label: "Roofing", delay: 1 },
                { icon: "🎨", label: "Painting", delay: 1.5 },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 + item.delay }}
                  className="absolute"
                  style={{
                    top: `${20 + i * 20}%`,
                    [i % 2 === 0 ? "left" : "right"]: "-10%",
                  }}
                >
                  <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-card/80 px-3 py-2 backdrop-blur-sm">
                    <span className="text-lg">{item.icon}</span>
                    <span className="text-xs font-medium text-foreground">
                      {item.label}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
