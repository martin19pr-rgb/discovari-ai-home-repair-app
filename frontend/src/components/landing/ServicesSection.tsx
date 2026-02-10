import { motion } from "framer-motion";
import { 
  Droplets, 
  Zap, 
  Home, 
  Paintbrush, 
  Wind, 
  Lock,
  Hammer,
  TreePine
} from "lucide-react";

const services = [
  {
    icon: Droplets,
    title: "Plumbing",
    description: "Leaks, blockages, geyser repairs, and bathroom installations",
    priceRange: "R500 - R8,000",
    popular: true,
  },
  {
    icon: Zap,
    title: "Electrical",
    description: "Wiring, outlets, lighting, and DB board repairs",
    priceRange: "R600 - R12,000",
    popular: true,
  },
  {
    icon: Home,
    title: "Roofing",
    description: "Leak repairs, tile replacement, and waterproofing",
    priceRange: "R2,000 - R15,000",
    popular: false,
  },
  {
    icon: Paintbrush,
    title: "Painting",
    description: "Interior & exterior painting, touch-ups, and wallpaper",
    priceRange: "R1,500 - R20,000",
    popular: false,
  },
  {
    icon: Wind,
    title: "HVAC",
    description: "Aircon installation, servicing, and repairs",
    priceRange: "R800 - R10,000",
    popular: false,
  },
  {
    icon: Lock,
    title: "Security",
    description: "Locks, gates, alarm systems, and CCTV installation",
    priceRange: "R400 - R15,000",
    popular: false,
  },
  {
    icon: Hammer,
    title: "General Repairs",
    description: "Doors, windows, flooring, and handyman services",
    priceRange: "R300 - R5,000",
    popular: true,
  },
  {
    icon: TreePine,
    title: "Landscaping",
    description: "Garden maintenance, irrigation, and outdoor structures",
    priceRange: "R500 - R25,000",
    popular: false,
  },
];

const ServicesSection = () => {
  return (
    <section className="relative py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <span className="mb-4 inline-block rounded-full border border-primary/30 bg-primary/5 px-4 py-1 text-sm text-primary">
            Our Services
          </span>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Home Repair Categories
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Real-world pricing for South Africa. Get accurate quotes from our AI and local contractors.
          </p>
        </motion.div>

        {/* Services grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -4 }}
              className="group relative overflow-hidden rounded-2xl border border-border/40 bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-xl"
            >
              {/* Popular badge */}
              {service.popular && (
                <div className="absolute right-4 top-4 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-primary">
                  Popular
                </div>
              )}

              {/* Icon */}
              <div className="mb-4 inline-flex rounded-xl border border-border/40 bg-muted/50 p-3 transition-colors group-hover:border-primary/30 group-hover:bg-primary/5">
                <service.icon className="h-6 w-6 text-primary" />
              </div>

              {/* Content */}
              <h3 className="mb-2 text-lg font-semibold text-foreground">
                {service.title}
              </h3>
              <p className="mb-4 text-sm text-muted-foreground">
                {service.description}
              </p>

              {/* Price range */}
              <div className="flex items-center justify-between border-t border-border/40 pt-4">
                <span className="text-xs text-muted-foreground">Est. price</span>
                <span className="font-semibold text-primary">{service.priceRange}</span>
              </div>

              {/* Hover gradient */}
              <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </motion.div>
          ))}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 text-center"
        >
          <p className="text-muted-foreground">
            Don't see your service?{" "}
            <a href="#contact" className="font-medium text-primary hover:underline">
              Contact us
            </a>{" "}
            and we'll connect you with the right contractor.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default ServicesSection;
