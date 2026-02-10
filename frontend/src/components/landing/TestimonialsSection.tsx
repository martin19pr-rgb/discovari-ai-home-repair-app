import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Thendo Mukwevho",
    location: "Louis Trichardt, Limpopo",
    rating: 5,
    text: "The AI diagnosed my geyser issue perfectly. Had a contractor at my door within 2 hours. Incredible service!",
    service: "Plumbing",
    avatar: "TM",
  },
  {
    name: "Nadia van der Berg",
    location: "Polokwane, Limpopo",
    rating: 5,
    text: "I just spoke to the AI assistant about my roof leak and it understood exactly what I meant. So easy to use!",
    service: "Roofing",
    avatar: "SV",
  },
  {
    name: "Juctice Msimango",
    location: "Johannesburg, Gauteng",
    rating: 5,
    text: "Finally, a platform that connects you with reliable contractors. The price estimates were spot-on too.",
    service: "Electrical",
    avatar: "DN",
  },
  {
    name: "Matapelo Mathabatha",
    location: "Pretoria, Gauteng",
    rating: 5,
    text: "Used the voice feature while my hands were busy. Booked a painter in minutes. This is the future!",
    service: "Painting",
    avatar: "LP",
  },
];

const TestimonialsSection = () => {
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
            Testimonials
          </span>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            What Homeowners Say
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Join thousands of satisfied customers across South Africa
          </p>
        </motion.div>

        {/* Testimonials grid */}
        <div className="grid gap-6 md:grid-cols-2">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="relative rounded-2xl border border-border/40 bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-lg"
            >
              {/* Quote icon */}
              <Quote className="absolute right-6 top-6 h-8 w-8 text-primary/10" />

              {/* Rating */}
              <div className="mb-4 flex gap-1">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                ))}
              </div>

              {/* Text */}
              <p className="mb-6 text-muted-foreground">
                "{testimonial.text}"
              </p>

              {/* Author */}
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {testimonial.avatar}
                </div>
                <div>
                  <div className="font-semibold text-foreground">{testimonial.name}</div>
                  <div className="text-sm text-muted-foreground">{testimonial.location}</div>
                </div>
                <div className="ml-auto rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  {testimonial.service}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
