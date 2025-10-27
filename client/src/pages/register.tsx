import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Shield, CheckCircle2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import type { SubscriptionPlan } from "@shared/schema";

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  // Get planId from query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const planId = params.get("planId");
    if (planId) {
      setSelectedPlanId(planId);
    }
  }, []);

  // Fetch the selected plan details
  const { data: plan } = useQuery<SubscriptionPlan>({
    queryKey: ["/api/subscription-plans", selectedPlanId],
    queryFn: async () => {
      const plans = await fetch("/api/subscription-plans").then(r => r.json());
      return plans.find((p: SubscriptionPlan) => p.id === selectedPlanId);
    },
    enabled: !!selectedPlanId,
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      email: formData.get("email") as string,
      password: formData.get("password") as string,
      confirmPassword: formData.get("confirmPassword") as string,
      firstName: formData.get("firstName") as string,
      lastName: formData.get("lastName") as string,
    };

    // Validate passwords match
    if (data.password !== data.confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure both passwords are the same",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      await apiRequest("/api/auth/local/register", "POST", {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        planId: selectedPlanId || undefined, // Pass the selected plan ID if available
      });

      toast({
        title: "Account created successfully",
        description: `Welcome! ${plan ? `You're now subscribed to the ${plan.name} plan.` : "You're now logged in."}`,
      });

      // Redirect to dashboard
      setLocation("/dashboard");
    } catch (error: any) {
      console.error("Registration error:", error);
      console.error("Full error object:", JSON.stringify(error, null, 2));
      
      // Parse error message from server response
      let errorMessage = "Failed to create account";
      const errorString = error.message || error.toString();
      
      console.log("Error string:", errorString);
      
      // Try to extract JSON error message (format: "400: {"error":"message"}")
      const jsonMatch = errorString.match(/\{.*\}/);
      if (jsonMatch) {
        try {
          const errorJson = JSON.parse(jsonMatch[0]);
          errorMessage = errorJson.error || errorMessage;
          console.log("Parsed error message:", errorMessage);
        } catch (e) {
          console.error("Failed to parse error JSON:", e);
          errorMessage = errorString;
        }
      } else if (errorString) {
        errorMessage = errorString;
      }
      
      console.log("Final error message for toast:", errorMessage);
      
      toast({
        title: "Registration failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Professional background pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.08),transparent_50%),radial-gradient(circle_at_70%_80%,rgba(96,165,250,0.06),transparent_50%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      
      {/* Accent glow effects */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-400/5 rounded-full blur-3xl" />

      <Card className="w-full max-w-md relative z-10 shadow-2xl border-slate-700/50 bg-slate-900/80 backdrop-blur-sm">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center ring-2 ring-blue-500/20">
              <Shield className="w-6 h-6 text-blue-400" />
            </div>
          </div>
          <CardTitle className="text-2xl text-center text-slate-100">Create an account</CardTitle>
          <CardDescription className="text-center text-slate-400">
            Enter your information to get started with vehicle threat analysis
          </CardDescription>
          {plan && (
            <div className="mt-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-300">Selected Plan:</span>
                <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                  {plan.name}
                </Badge>
              </div>
              {plan.trialDays && plan.trialDays > 0 && (
                <p className="text-xs text-slate-400">
                  <CheckCircle2 className="w-3 h-3 inline mr-1 text-blue-400" />
                  Includes {plan.trialDays}-day free trial
                </p>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName" className="text-slate-300">First Name</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  type="text"
                  placeholder="John"
                  required
                  className="bg-slate-800/50 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20"
                  data-testid="input-first-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="text-slate-300">Last Name</Label>
                <Input
                  id="lastName"
                  name="lastName"
                  type="text"
                  placeholder="Doe"
                  required
                  className="bg-slate-800/50 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20"
                  data-testid="input-last-name"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-300">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="john.doe@example.com"
                required
                className="bg-slate-800/50 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20"
                data-testid="input-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-300">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                minLength={8}
                className="bg-slate-800/50 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20"
                data-testid="input-password"
              />
              <p className="text-xs text-slate-500">
                Must be at least 8 characters
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-slate-300">Confirm Password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="••••••••"
                required
                minLength={8}
                className="bg-slate-800/50 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20"
                data-testid="input-confirm-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-blue-600 text-white"
              disabled={isLoading}
              data-testid="button-register"
            >
              {isLoading ? "Creating account..." : "Create account"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            <span className="text-slate-400">Already have an account? </span>
            <button
              onClick={() => setLocation("/login")}
              className="text-blue-400 hover:text-blue-300 hover:underline"
              data-testid="link-login"
            >
              Sign in
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
