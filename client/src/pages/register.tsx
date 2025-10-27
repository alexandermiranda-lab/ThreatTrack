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
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-white">
      <Card className="w-full max-w-md shadow-lg border-slate-200">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center ring-2 ring-blue-100">
              <Shield className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <CardTitle className="text-2xl text-center text-slate-900">Create an account</CardTitle>
          <CardDescription className="text-center text-slate-600">
            Enter your information to get started with vehicle threat analysis
          </CardDescription>
          {plan && (
            <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Selected Plan:</span>
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-blue-200">
                  {plan.name}
                </Badge>
              </div>
              {plan.trialDays && plan.trialDays > 0 && (
                <p className="text-xs text-slate-600">
                  <CheckCircle2 className="w-3 h-3 inline mr-1 text-blue-600" />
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
                <Label htmlFor="firstName" className="text-slate-700">First Name</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  type="text"
                  placeholder="John"
                  required
                  className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                  data-testid="input-first-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="text-slate-700">Last Name</Label>
                <Input
                  id="lastName"
                  name="lastName"
                  type="text"
                  placeholder="Doe"
                  required
                  className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                  data-testid="input-last-name"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="john.doe@example.com"
                required
                className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                data-testid="input-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-700">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                minLength={8}
                className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                data-testid="input-password"
              />
              <p className="text-xs text-slate-500">
                Must be at least 8 characters
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-slate-700">Confirm Password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="••••••••"
                required
                minLength={8}
                className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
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
            <span className="text-slate-600">Already have an account? </span>
            <button
              onClick={() => setLocation("/login")}
              type="button"
              className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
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
