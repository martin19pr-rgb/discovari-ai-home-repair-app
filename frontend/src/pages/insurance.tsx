import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Check, AlertCircle, CreditCard } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';

interface InsurancePlan {
  id: string;
  name: string;
  description: string;
  monthlyPrice: number;
  coverage: string[];
  maxCoverage: number;
  category?: string;
  popular?: boolean;
}

const insurancePlans: InsurancePlan[] = [
  {
    id: 'basic',
    name: 'Basic Coverage',
    description: 'Essential protection for common repairs',
    monthlyPrice: 200,
    coverage: [
      'Up to R5,000 per claim',
      'Plumbing & Electrical covered',
      'Priority contractor matching',
      '6-month warranty extension',
    ],
    maxCoverage: 5000,
    category: 'General',
  },
  {
    id: 'roof',
    name: 'Roof Plan',
    description: 'Specialized coverage for roof repairs',
    monthlyPrice: 200,
    coverage: [
      'Up to R10,000 per claim',
      'Roof leak repairs',
      'Tile replacement',
      'Waterproofing services',
      '12-month warranty',
    ],
    maxCoverage: 10000,
    category: 'Roofing',
    popular: true,
  },
  {
    id: 'comprehensive',
    name: 'Comprehensive Plan',
    description: 'Complete protection for all home repairs',
    monthlyPrice: 450,
    coverage: [
      'Up to R25,000 per claim',
      'All repair categories covered',
      'Emergency service priority',
      '24/7 support access',
      '18-month warranty extension',
      'No excess fees',
    ],
    maxCoverage: 25000,
    category: 'All',
    popular: true,
  },
];

export default function InsurancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [userInsurance, setUserInsurance] = useState<any>(null);

  // Fetch user's current insurance
  useState(() => {
    if (user) {
      fetchUserInsurance();
    }
  });

  const fetchUserInsurance = async () => {
    try {
      const { data, error } = await supabase
        .from('user_insurance')
        .select('*')
        .eq('user_id', user?.id)
        .eq('active', true)
        .single();

      if (!error && data) {
        setUserInsurance(data);
      }
    } catch (err) {
      console.error('Error fetching insurance:', err);
    }
  };

  const handleSubscribe = async (planId: string) => {
    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to subscribe to insurance.',
        variant: 'destructive',
      });
      navigate('/login');
      return;
    }

    setIsSubscribing(true);
    setSelectedPlan(planId);

    try {
      const plan = insurancePlans.find(p => p.id === planId);
      if (!plan) {
        throw new Error('Plan not found');
      }

      // In production, this would integrate with Stripe or payment provider
      // For now, we'll store it in the database
      const { data, error } = await supabase
        .from('user_insurance')
        .insert({
          user_id: user.id,
          plan_id: planId,
          plan_name: plan.name,
          monthly_price: plan.monthlyPrice,
          max_coverage: plan.maxCoverage,
          active: true,
          start_date: new Date().toISOString(),
          next_billing_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      toast({
        title: 'Insurance activated!',
        description: `You've successfully subscribed to ${plan.name}.`,
      });

      setUserInsurance(data);
      
      // In production, redirect to payment page
      // navigate('/payment', { state: { plan, type: 'insurance' } });
    } catch (err: any) {
      console.error('Error subscribing to insurance:', err);
      toast({
        title: 'Subscription failed',
        description: err.message || 'Could not subscribe. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubscribing(false);
      setSelectedPlan(null);
    }
  };

  const handleCancel = async () => {
    if (!userInsurance) return;

    try {
      const { error } = await supabase
        .from('user_insurance')
        .update({ active: false, cancelled_date: new Date().toISOString() })
        .eq('id', userInsurance.id);

      if (error) throw error;

      toast({
        title: 'Insurance cancelled',
        description: 'Your insurance subscription has been cancelled.',
      });

      setUserInsurance(null);
    } catch (err: any) {
      toast({
        title: 'Cancellation failed',
        description: err.message || 'Could not cancel subscription.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Insurance Plans</h1>
        <p className="text-muted-foreground">
          Protect your home repairs with our comprehensive insurance options. Choose the plan that fits your needs.
        </p>
      </div>

      {userInsurance && (
        <Card className="mb-8 border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-600" />
              Active Coverage: {userInsurance.plan_name}
            </CardTitle>
            <CardDescription>
              Monthly payment: {new Intl.NumberFormat('en-ZA', {
                style: 'currency',
                currency: 'ZAR',
              }).format(userInsurance.monthly_price)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Max coverage per claim: {new Intl.NumberFormat('en-ZA', {
                style: 'currency',
                currency: 'ZAR',
              }).format(userInsurance.max_coverage)}
            </p>
            <p className="text-xs text-muted-foreground">
              Next billing date: {new Date(userInsurance.next_billing_date).toLocaleDateString('en-ZA')}
            </p>
          </CardContent>
          <CardFooter>
            <Button variant="outline" onClick={handleCancel}>
              Cancel Subscription
            </Button>
          </CardFooter>
        </Card>
      )}

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {insurancePlans.map((plan) => {
          const isActive = userInsurance?.plan_id === plan.id;
          
          return (
            <Card
              key={plan.id}
              className={`relative ${plan.popular ? 'border-primary shadow-lg' : ''} ${
                isActive ? 'border-green-500 bg-green-50' : ''
              }`}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
                  Most Popular
                </Badge>
              )}
              {isActive && (
                <Badge variant="outline" className="absolute -top-3 right-4 bg-green-500 text-white">
                  Active
                </Badge>
              )}

              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  {plan.name}
                </CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="mt-4">
                  <div className="text-3xl font-bold">
                    {new Intl.NumberFormat('en-ZA', {
                      style: 'currency',
                      currency: 'ZAR',
                      minimumFractionDigits: 0,
                    }).format(plan.monthlyPrice)}
                    <span className="text-base font-normal text-muted-foreground">/month</span>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <ul className="space-y-3">
                  {plan.coverage.map((item, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                <Button
                  className="w-full"
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={isSubscribing || isActive}
                  variant={plan.popular && !isActive ? 'default' : 'outline'}
                >
                  {isActive ? 'Currently Active' : isSubscribing && selectedPlan === plan.id ? 'Processing...' : 'Subscribe'}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600" />
            How Insurance Works
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">Coverage Details</h4>
            <p className="text-sm text-muted-foreground">
              When you subscribe to an insurance plan, you're protected against unexpected repair costs. 
              If a repair qualifies for coverage, you'll only pay the deductible (if applicable), and 
              Discovari AI covers the rest up to your plan's maximum.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-2">Warranty Extension</h4>
            <p className="text-sm text-muted-foreground">
              All completed repairs are automatically covered by warranty. Insurance plans extend this 
              warranty period, giving you additional peace of mind.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-2">Flexible Cancellation</h4>
            <p className="text-sm text-muted-foreground">
              You can cancel your subscription at any time. Coverage remains active until the end of 
              your current billing period.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
