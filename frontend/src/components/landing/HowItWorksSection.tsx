import { motion } from "framer-motion";
import {
  Camera,
  Brain,
  Users,
  Calendar,
  CheckCircle,
  Zap,
  BarChart3,
  Shield,
  MessageSquare,
  Loader,
  Sparkles,
  AlertCircle,
  Activity,
} from "lucide-react";

const steps = [
  {
    icon: Camera,
    title: "Report Damage",
    description:
      "Snap a photo or speak to our AI about your home issue. Our voice assistant understands natural language.",
    color: "from-blue-500 to-blue-600",
  },
  {
    icon: Brain,
    title: "AI Diagnosis",
    description:
      "Get instant analysis with cost estimates, severity assessment, and recommended solutions.",
    color: "from-purple-500 to-purple-600",
  },
  {
    icon: Users,
    title: "Smart Matching",
    description:
      "We match you with vetted local contractors based on specialty, availability, and ratings.",
    color: "from-green-500 to-green-600",
  },
  {
    icon: Calendar,
    title: "Book & Track",
    description:
      "Schedule via voice or tap. Track your contractor in real-time and communicate directly.",
    color: "from-orange-500 to-orange-600",
  },
  {
    icon: CheckCircle,
    title: "Job Complete",
    description:
      "Pay securely, rate the service, and get warranty coverage for peace of mind.",
    color: "from-emerald-500 to-emerald-600",
  },
];

// New automation features
const newFeatures = [
  {
    icon: Sparkles,
    title: "AI Assistant Greeting",
    description:
      "Automatic onboarding with 6 service highlights right after sign-in.",
    color: "from-amber-500 to-orange-500",
  },
  {
    icon: Zap,
    title: "Damage Analysis AI",
    description:
      "Computer Vision identifies damage type, severity, and repair costs instantly.",
    color: "from-cyan-500 to-blue-500",
  },
  {
    icon: BarChart3,
    title: "Contractor Matching",
    description:
      "Smart algorithm matches you with best-fit contractors by skill, availability & location.",
    color: "from-green-500 to-emerald-500",
  },
  {
    icon: Calendar,
    title: "Auto-Booking",
    description:
      "Voice or tap-based scheduling. Contractors notified instantly.",
    color: "from-indigo-500 to-purple-500",
  },
  {
    icon: Shield,
    title: "Warranty & Insurance",
    description:
      "Automatic coverage options. Protect your repairs and your budget.",
    color: "from-red-500 to-rose-500",
  },
  {
    icon: Activity,
    title: "Predictive Maintenance",
    description:
      "AI alerts you to potential issues before they become expensive problems.",
    color: "from-yellow-500 to-amber-500",
  },
  {
    icon: MessageSquare,
    title: "Voice Commands",
    description:
      "Control everything hands-free. Report damage, track jobs, message contractors.",
    color: "from-pink-500 to-rose-500",
  },
  {
    icon: AlertCircle,
    title: "Smart Error Handling",
    description:
      "Helpful diagnostics & next steps if something goes wrong. We've got your back.",
    color: "from-slate-500 to-gray-500",
  },
];

const HowItWorksSection = () => {
  return (
    <section className="relative bg-muted/30 py-20 lg:py-32">
      {/* Section background pattern */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--primary)) 1px, transparent 0)`,
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <span className="mb-4 inline-block rounded-full border border-primary/30 bg-primary/5 px-4 py-1 text-sm text-primary">
            Simple Process
          </span>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            How Discovari AI Works
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            From damage report to completed repair in five simple steps
          </p>
        </motion.div>

        {/* Steps */}
        <div className="relative">
          {/* Connection line */}
          <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-primary/20 via-primary/40 to-primary/20 lg:block" />

          <div className="space-y-12 lg:space-y-0">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className={`relative flex flex-col lg:flex-row ${
                  index % 2 === 0 ? "lg:flex-row" : "lg:flex-row-reverse"
                } items-center gap-8 lg:gap-16`}
              >
                {/* Step number indicator for desktop */}
                <div className="absolute left-1/2 hidden h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border-4 border-background bg-primary text-lg font-bold text-primary-foreground lg:flex">
                  {index + 1}
                </div>

                {/* Content card */}
                <div
                  className={`flex-1 ${index % 2 === 0 ? "lg:text-right" : "lg:text-left"}`}
                >
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="group rounded-2xl border border-border/40 bg-card p-6 shadow-lg transition-all duration-300 hover:border-primary/30 hover:shadow-xl"
                  >
                    <div
                      className={`mb-4 flex items-center gap-4 ${index % 2 === 0 ? "lg:flex-row-reverse" : ""}`}
                    >
                      {/* Mobile step number */}
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground lg:hidden">
                        {index + 1}
                      </div>

                      <div
                        className={`rounded-xl bg-gradient-to-br ${step.color} p-3`}
                      >
                        <step.icon className="h-6 w-6 text-white" />
                      </div>

                      <h3 className="text-xl font-semibold text-foreground">
                        {step.title}
                      </h3>
                    </div>

                    <p className="text-muted-foreground">{step.description}</p>
                  </motion.div>
                </div>

                {/* Spacer for alternating layout */}
                <div className="hidden flex-1 lg:block" />
              </motion.div>
            ))}
          </div>
        </div>

        {/* New Automation Features Section */}
        <div className="mt-32">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 text-center"
          >
            <span className="mb-4 inline-block rounded-full border border-primary/30 bg-primary/5 px-4 py-1 text-sm text-primary">
              Advanced Capabilities
            </span>
            <h2 className="mb-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              What We Automate For You
            </h2>
            <p className="mx-auto max-w-2xl text-base text-muted-foreground">
              8 powerful AI-driven features to make home repairs effortless
            </p>
          </motion.div>

          {/* Features Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {newFeatures.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="group"
              >
                <div className="relative h-full rounded-xl border border-border/40 bg-card/50 p-4 backdrop-blur-sm transition-all duration-300 hover:border-primary/30 hover:bg-card hover:shadow-lg">
                  {/* Icon background */}
                  <div
                    className={`mb-3 inline-flex rounded-lg bg-gradient-to-br ${feature.color} p-2 text-white transition-transform duration-300 group-hover:scale-110`}
                  >
                    <feature.icon className="h-5 w-5" />
                  </div>

                  {/* Content */}
                  <h3 className="mb-2 text-sm font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>

                  {/* Animated accent */}
                  <div
                    className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${feature.color} rounded-b-xl scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
