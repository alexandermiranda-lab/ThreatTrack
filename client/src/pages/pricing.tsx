import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle2, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { SubscriptionPlan } from "@shared/schema";
import { useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function Pricing() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");

  const { data: plans, isLoading } = useQuery<SubscriptionPlan[]>({
    queryKey: ["/api/subscription-plans"],
  });

  const subscriptionMutation = useMutation({
    mutationFn: async ({ planId, cycle }: { planId: string; cycle: string }) => {
      await apiRequest("/api/user/subscription", "POST", { planId, billingCycle: cycle });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Success!",
        description: "Your subscription has been activated",
      });
      window.location.href = "/dashboard";
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Please sign in",
          description: "You need to sign in to subscribe",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to create subscription",
        variant: "destructive",
      });
    },
  });

  const handleSubscribe = (planId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Create your account",
        description: "Sign up to get started with your selected plan",
      });
      setTimeout(() => {
        window.location.href = `/register?planId=${planId}`;
      }, 1000);
      return;
    }

    subscriptionMutation.mutate({ planId, cycle: billingCycle });
  };

  const formatPrice = (cents: number | null | undefined, cycle: "monthly" | "yearly") => {
    if (!cents) return "Contact Sales";
    const dollars = cents / 100;
    if (cycle === "monthly") {
      return `$${dollars.toFixed(0)}/mo`;
    }
    const monthlyPrice = dollars / 12;
    return `$${monthlyPrice.toFixed(0)}/mo`;
  };

  const getSavings = (monthly: number, yearly: number | null) => {
    if (!yearly) return null;
    const yearlySavings = (monthly * 12) - yearly;
    return Math.round((yearlySavings / (monthly * 12)) * 100);
  };

  if (isLoading || authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Header />
        <div className="flex-1 flex items-center justify-center bg-white">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-slate-600">Loading pricing plans...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex-1 py-12 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <Badge variant="secondary" className="mb-4">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Simple, Transparent Pricing
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">
            Choose Your Plan
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Start with our entry-level plan or scale up for unlimited analysis. No hidden fees.
          </p>
        </div>

        {/* Billing Toggle */}
        <div className="flex justify-center mb-12">
          <Tabs value={billingCycle} onValueChange={(v) => setBillingCycle(v as "monthly" | "yearly")} className="w-auto">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="monthly" data-testid="tab-monthly">Monthly</TabsTrigger>
              <TabsTrigger value="yearly" data-testid="tab-yearly">
                Yearly
                <Badge variant="secondary" className="ml-2 text-xs">Save 20%</Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {plans?.map((plan, index) => {
            const price = billingCycle === "monthly" ? plan.priceMonthly : plan.priceYearly;
            const savings = getSavings(plan.priceMonthly, plan.priceYearly);
            const isPopular = plan.name === "professional";
            const currentPlan = user?.subscription?.plan.id === plan.id;

            return (
              <Card 
                key={plan.id} 
                className={`relative ${isPopular ? 'border-2 border-primary shadow-xl scale-105' : ''}`}
                data-testid={`card-plan-${plan.name}`}
              >
                {isPopular && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <Badge className="px-4 py-1">Most Popular</Badge>
                  </div>
                )}

                <CardHeader className="pb-8">
                  <CardTitle className="text-2xl">{plan.displayName}</CardTitle>
                  <CardDescription className="text-base">{plan.description}</CardDescription>
                  
                  <div className="pt-4">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold">
                        {formatPrice(price, billingCycle)}
                      </span>
                      {billingCycle === "yearly" && savings && (
                        <Badge variant="secondary" className="text-xs">
                          Save {savings}%
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      {billingCycle === "yearly" && "Billed annually"}
                      {billingCycle === "monthly" && "Billed monthly"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {plan.videoLimit === -1 
                        ? "Unlimited videos per month"
                        : `${plan.videoLimit} video${plan.videoLimit > 1 ? 's' : ''} per month`
                      }
                    </p>
                    {plan.trialDays && (
                      <div className="mt-3">
                        <Badge variant="secondary" className="text-xs">
                          <Sparkles className="w-3 h-3 mr-1" />
                          {plan.trialDays} day free trial
                        </Badge>
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  <div className="space-y-3">
                    {(plan.features as string[]).map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t">
                    <p className="text-sm text-muted-foreground">
                      {plan.videoLimit === -1 
                        ? "Premium unlimited access" 
                        : "Additional videos available on request"
                      }
                    </p>
                  </div>

                  {currentPlan ? (
                    <Button 
                      className="w-full" 
                      variant="secondary" 
                      disabled
                      data-testid={`button-current-${plan.name}`}
                    >
                      Current Plan
                    </Button>
                  ) : (
                    <Button 
                      className="w-full" 
                      variant={isPopular ? "default" : "outline"}
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={subscriptionMutation.isPending}
                      data-testid={`button-subscribe-${plan.name}`}
                    >
                      {subscriptionMutation.isPending ? "Processing..." : "Get Started"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* FAQ or Additional Info */}
        <div className="text-center text-muted-foreground max-w-2xl mx-auto">
          <p className="text-sm">
            All plans include secure storage, AI-powered analysis, and can be canceled anytime. 
            Need a custom solution? <a href="/api/login" className="text-primary hover:underline">Contact us</a>.
          </p>
        </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
