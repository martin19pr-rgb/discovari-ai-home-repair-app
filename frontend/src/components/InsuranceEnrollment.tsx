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
import { Check, Shield, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface InsurancePlan {
  id: string;
  plan_name: string;
  coverage_type: string;
  coverage_items: string[];
  max_claim_amount: number;
  deductible_cents: number;
  monthly_premium_cents: number;
  coverage_areas: string[];
  description: string;
}

interface InsuranceProps {
  userId: string;
  onEnroll?: (policyId: string, planName: string) => void;
}

export const InsuranceEnrollment: React.FC<InsuranceProps> = ({
  userId,
  onEnroll,
}) => {
  const [plans, setPlans] = useState<InsurancePlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchInsurancePlans();
  }, []);

  const fetchInsurancePlans = async () => {
    try {
      const response = await fetch("/api/insurance/plans");
      const data = await response.json();
      setPlans(data);
    } catch (error) {
      console.error("Error fetching insurance plans:", error);
      toast({
        title: "Error",
        description: "Failed to load insurance plans",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollPlan = async (plan: InsurancePlan) => {
    try {
      const response = await fetch("/api/insurance/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          plan_id: plan.id,
        }),
      });

      if (!response.ok) throw new Error("Failed to enroll");
      const policy = await response.json();

      setSelectedPlan(plan.id);
      toast({
        title: "Success!",
        description: `You've enrolled in ${plan.plan_name}. Policy #${policy.policy_number}`,
      });

      onEnroll?.(policy.id, plan.plan_name);
    } catch (error) {
      console.error("Error enrolling:", error);
      toast({
        title: "Error",
        description: "Failed to enroll in plan. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>🛡️ Home Insurance</CardTitle>
          <CardDescription>Loading insurance options...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const getCoverageColor = (type: string) => {
    const colors: Record<string, string> = {
      appliances: "bg-blue-100 text-blue-800",
      plumbing: "bg-cyan-100 text-cyan-800",
      electrical: "bg-yellow-100 text-yellow-800",
      comprehensive: "bg-purple-100 text-purple-800",
    };
    return colors[type] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-6 h-6" /> Home Insurance Plans
        </h2>
        <p className="text-gray-600 text-sm mt-2">
          Protect your home with comprehensive coverage for appliances,
          plumbing, electrical systems, and more.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <Card
            key={plan.id}
            className={`cursor-pointer transition-all ${
              selectedPlan === plan.id ? "ring-2 ring-blue-500 shadow-lg" : ""
            } hover:shadow-md`}
            onClick={() => handleEnrollPlan(plan)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{plan.plan_name}</CardTitle>
                  <CardDescription className="text-xs">
                    {plan.coverage_type}
                  </CardDescription>
                </div>
                {plan.coverage_type === "comprehensive" && (
                  <Badge className="text-xs">Best Value</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Monthly Premium */}
              <div className="border-b pb-3">
                <p className="text-xs text-gray-600">Monthly Premium</p>
                <div className="text-2xl font-bold">
                  ${(plan.monthly_premium_cents / 100).toFixed(2)}
                  <span className="text-sm text-gray-600">/mo</span>
                </div>
              </div>

              {/* Coverage Details */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-700">Coverage:</p>
                <ul className="space-y-1">
                  {plan.coverage_items.slice(0, 3).map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs">
                      <Check className="w-3 h-3 text-green-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                  {plan.coverage_items.length > 3 && (
                    <li className="text-xs text-gray-500">
                      +{plan.coverage_items.length - 3} more
                    </li>
                  )}
                </ul>
              </div>

              {/* Max Claim & Deductible */}
              <div className="bg-gray-50 p-2 rounded space-y-1">
                <p className="text-xs text-gray-700">
                  <span className="font-semibold">Max Claim:</span> $
                  {(plan.max_claim_amount / 100).toFixed(0)}
                </p>
                <p className="text-xs text-gray-700">
                  <span className="font-semibold">Deductible:</span> $
                  {(plan.deductible_cents / 100).toFixed(0)}
                </p>
              </div>

              <Button
                className="w-full text-xs h-8"
                variant={selectedPlan === plan.id ? "default" : "outline"}
                onClick={(e) => {
                  e.stopPropagation();
                  handleEnrollPlan(plan);
                }}
              >
                {selectedPlan === plan.id ? "✓ Enrolled" : "Enroll Now"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Coverage Areas */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            Coverage Areas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              "kitchen",
              "bathroom",
              "laundry",
              "plumbing",
              "electrical",
              "hvac",
              "appliances",
              "roof",
            ].map((area) => (
              <div key={area} className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600" />
                <span className="text-sm capitalize">{area}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Benefits */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Why Choose Our Insurance?</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex gap-3">
            <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm">Comprehensive Coverage</p>
              <p className="text-xs text-gray-600">
                Multiple coverage options to protect your entire home
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm">Fast Claims Process</p>
              <p className="text-xs text-gray-600">
                Submit claims and get approval in as little as 48 hours
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm">24/7 Support</p>
              <p className="text-xs text-gray-600">
                Dedicated support team available anytime you need assistance
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm">Network of Contractors</p>
              <p className="text-xs text-gray-600">
                Access to pre-approved contractors for quality repairs
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InsuranceEnrollment;
