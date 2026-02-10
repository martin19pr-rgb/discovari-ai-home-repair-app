import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, AlertCircle, Tag } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface WarrantyPlan {
  id: string;
  plan_name: string;
  plan_type: "basic" | "premium" | "extended";
  duration_days: number;
  coverage_scope: string;
  price_cents: number;
  description: string;
  included_services: string[];
}

interface WarrantySelectionProps {
  bookingId: string;
  customerId: string;
  onSelect?: (planId: string, cost: number) => void;
}

export const WarrantySelection: React.FC<WarrantySelectionProps> = ({
  bookingId,
  customerId,
  onSelect,
}) => {
  const [plans, setPlans] = useState<WarrantyPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchWarrantyPlans();
  }, []);

  const fetchWarrantyPlans = async () => {
    try {
      const response = await fetch("/api/warranty/plans");
      const data = await response.json();
      setPlans(data);
    } catch (error) {
      console.error("Error fetching warranty plans:", error);
      toast({
        title: "Error",
        description: "Failed to load warranty plans",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = async (plan: WarrantyPlan) => {
    try {
      setSelectedPlan(plan.id);

      const response = await fetch("/api/warranty/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: bookingId,
          plan_id: plan.id,
          customer_id: customerId,
        }),
      });

      if (!response.ok) throw new Error("Failed to purchase warranty");

      toast({
        title: "Success!",
        description: `${plan.plan_name} warranty added to your booking`,
      });

      onSelect?.(plan.id, plan.price_cents);
    } catch (error) {
      console.error("Error selecting warranty:", error);
      toast({
        title: "Error",
        description: "Failed to add warranty. Please try again.",
        variant: "destructive",
      });
      setSelectedPlan(null);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>🛡️ Add Warranty Protection</CardTitle>
          <CardDescription>Loading warranty options...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const getPlanColor = (type: string) => {
    switch (type) {
      case "basic":
        return "border-gray-300";
      case "premium":
        return "border-blue-400";
      case "extended":
        return "border-amber-400";
      default:
        return "border-gray-300";
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <span>🛡️</span> Warranty Protection
        </h2>
        <p className="text-gray-600 text-sm mt-2">
          Protect your repair with our coverage plans. All plans include both
          parts and labor.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* No warranty option */}
        <Card
          className={`cursor-pointer transition-all ${
            selectedPlan === null ? "ring-2 ring-green-500" : ""
          }`}
          onClick={() => {
            setSelectedPlan(null);
            onSelect?.(null, 0);
          }}
        >
          <CardHeader>
            <CardTitle className="text-lg">Skip Warranty</CardTitle>
            <CardDescription>No additional coverage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$0</div>
            <p className="text-sm text-gray-600 mt-2">One-time repair only</p>
            {selectedPlan === null && (
              <div className="mt-3 flex items-center gap-2 text-green-600">
                <Check className="w-4 h-4" />
                <span className="text-sm font-medium">Selected</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Available warranty plans */}
        {plans.map((plan) => (
          <Card
            key={plan.id}
            className={`cursor-pointer transition-all border-2 ${getPlanColor(plan.plan_type)} ${
              selectedPlan === plan.id ? "ring-2 ring-blue-500 shadow-lg" : ""
            }`}
            onClick={() => handleSelectPlan(plan)}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{plan.plan_name}</CardTitle>
                  <CardDescription>
                    {plan.duration_days} day coverage
                  </CardDescription>
                </div>
                {plan.plan_type === "extended" && (
                  <Badge className="bg-amber-100 text-amber-800">Popular</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-3xl font-bold">
                ${(plan.price_cents / 100).toFixed(2)}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">
                  Coverage includes:
                </p>
                <ul className="space-y-1">
                  {plan.included_services.map((service, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="capitalize">
                        {service.replace("_", " ")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-sm text-gray-600">{plan.description}</p>

              {selectedPlan === plan.id && (
                <div className="mt-3 flex items-center gap-2 text-blue-600">
                  <Check className="w-4 h-4" />
                  <span className="text-sm font-medium">Selected</span>
                </div>
              )}

              <Button
                className="w-full mt-4"
                variant={selectedPlan === plan.id ? "default" : "outline"}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectPlan(plan);
                }}
              >
                {selectedPlan === plan.id ? "✓ Selected" : "Select Plan"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedPlan && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-blue-900">
                  Why Choose Warranty?
                </p>
                <ul className="text-sm text-blue-800 space-y-1 mt-2">
                  <li>✓ Peace of mind with coverage protection</li>
                  <li>✓ Protection against unexpected costs</li>
                  <li>✓ Priority support if issues arise</li>
                  <li>✓ Covers parts and labor</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default WarrantySelection;
