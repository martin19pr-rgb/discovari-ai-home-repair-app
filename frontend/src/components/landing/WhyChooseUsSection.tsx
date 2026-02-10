import { motion } from "framer-motion";
import { 
  Shield, 
  Mic, 
  Clock, 
  MapPin, 
  Star, 
  BadgeCheck,
  Headphones,
  CreditCard
} from "lucide-react";

const features = [
  {
    icon: Mic,
    title: "Voice-Powered AI",
    description: "Describe your problem by speaking naturally. Our AI understands and diagnoses issues instantly.",
  },
  {
    icon: BadgeCheck,
    title: "Vetted Contractors",
    description: "Every contractor is verified, insured, and rated by real customers before joining our platform.",
  },
  {
    icon: Clock,
    title: "Fast Response",
    description: "Get matched with available contractors within minutes, not days. Emergency services available 24/7.",
  },
  {
    icon: MapPin,
    title: "Local Focus",
    description: "Contractors from Louis Trichardt to Johannesburg. Real-time tracking and accurate ETAs.",
  },
  {
    icon: Shield,
    title: "Insurance Options",
    description: "Protect your repairs with our coverage plans. From R200/month for complete peace of mind.",
  },
  {
    icon: Star,
    title: "Quality Guaranteed",
    description: "All work backed by our satisfaction guarantee. Issues? We'll make it right.",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    description: "Our AI assistant and support team are always available to help with questions.",
  },
  {
    icon: CreditCard,
    title: "Secure Payments",
    description: "Pay only when satisfied. Multiple payment options including EFT and card.",
  },
];

const WhyChooseUsSection = () => {
  return (
    <section className="relative bg-muted/30 py-20 lg:py-32">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -left-1/4 top-0 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -right-1/4 bottom-0 h-96 w-96 rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <span className="mb-4 inline-block rounded-full border border-primary/30 bg-primary/5 px-4 py-1 text-sm text-primary">
            Why Discovari AI
          </span>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Home Repairs Made Simple
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            The smarter way to maintain your home in South Africa
          </p>
        </motion.div>

        {/* Features grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              className="group rounded-2xl border border-border/40 bg-card/50 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary/30 hover:bg-card"
            >
              {/* Icon */}
              <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="h-6 w-6" />
              </div>

              {/* Content */}
              <h3 className="mb-2 text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUsSection;
