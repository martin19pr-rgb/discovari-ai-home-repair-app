import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "How does the AI diagnosis work?",
    answer: "Simply describe your home issue by speaking naturally or typing. Our AI analyzes your description (and photos if provided) to identify the problem, estimate costs based on South African market rates, and recommend the best solution. It's like having a home repair expert in your pocket.",
  },
  {
    question: "Are contractors vetted and insured?",
    answer: "Yes, every contractor on Discovari AI goes through a thorough verification process. We verify their identity, check references, confirm insurance coverage, and monitor ongoing ratings from customers. Only contractors meeting our quality standards remain on the platform.",
  },
  {
    question: "What areas do you serve?",
    answer: "We currently serve all major areas in Limpopo (including Louis Trichardt, Polokwane, Tzaneen) and Gauteng (Johannesburg, Pretoria, and surrounding areas). We're expanding to more provinces soon!",
  },
  {
    question: "How accurate are the price estimates?",
    answer: "Our AI provides estimates based on current South African market rates, considering factors like material costs, labor, and job complexity. While actual quotes from contractors may vary slightly, our estimates are typically within 10-15% of the final price.",
  },
  {
    question: "Can I use voice commands for everything?",
    answer: "Yes! Our voice-enabled AI assistant can help you describe issues, understand diagnoses, schedule appointments, and even navigate the app. Just tap the microphone icon and speak naturally in English or Afrikaans.",
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept EFT bank transfers, credit/debit cards (Visa, Mastercard), and selected mobile payment options. Payment is only processed after you've confirmed satisfaction with the completed work.",
  },
  {
    question: "What if I'm not satisfied with the work?",
    answer: "All jobs are backed by our satisfaction guarantee. If you're not happy with the work, contact us within 7 days and we'll work with the contractor to resolve the issue or connect you with another professional at no extra cost.",
  },
  {
    question: "How does the insurance option work?",
    answer: "Discovari AI offers optional coverage plans starting at R200/month. These plans cover unexpected repair costs, extend warranties on completed work, and provide priority support. You can add coverage during checkout or manage it in your account settings.",
  },
];

const FAQSection = () => {
  return (
    <section className="relative bg-muted/30 py-20 lg:py-32">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12 text-center"
        >
          <span className="mb-4 inline-block rounded-full border border-primary/30 bg-primary/5 px-4 py-1 text-sm text-primary">
            FAQ
          </span>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-muted-foreground">
            Everything you need to know about Discovari AI
          </p>
        </motion.div>

        {/* FAQ Accordion */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="rounded-xl border border-border/40 bg-card px-6 transition-colors hover:border-primary/30"
              >
                <AccordionTrigger className="text-left font-semibold hover:no-underline">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
};

export default FAQSection;
