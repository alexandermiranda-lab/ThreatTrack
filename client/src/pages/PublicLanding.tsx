import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Shield, ArrowRight, Check, Sparkles } from "lucide-react";

export default function PublicLanding() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto mb-16">
          <Badge className="mb-4" variant="outline">
            <Sparkles className="w-3 h-3 mr-1" />
            AI-Powered Intelligence Analysis
          </Badge>
          <h1 className="text-5xl font-bold text-slate-900 mb-6">
            Vehicle Threat Analysis Platform
          </h1>
          <p className="text-xl text-slate-600 mb-8">
            Join our community or unlock the full power of AI-driven vehicle threat detection and analysis
          </p>
        </div>

        {/* Two Account Options */}
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Community Account Option */}
          <Card className="relative border-2 hover-elevate">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <CardTitle className="text-2xl">Community Account</CardTitle>
              <CardDescription className="text-base">
                Join our intelligence community for free
              </CardDescription>
              <div className="pt-4">
                <div className="text-3xl font-bold text-slate-900">Free</div>
                <div className="text-sm text-slate-500">No credit card required</div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <h4 className="font-semibold text-slate-900">Included Features:</h4>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600">Access community intelligence feeds</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600">Browse and share threat analyses</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600">Participate in community discussions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600">Vote on shared intelligence</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600">Collaborate on investigations</span>
                  </li>
                </ul>
              </div>
              <Link href="/register/community">
                <Button 
                  className="w-full" 
                  variant="outline"
                  size="lg"
                  data-testid="button-join-community"
                >
                  Join Community
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <p className="text-xs text-slate-500 text-center">
                Upgrade to a paid plan anytime to unlock video analysis
              </p>
            </CardContent>
          </Card>

          {/* Full Platform Account Option */}
          <Card className="relative border-2 border-blue-500 hover-elevate">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <Badge className="bg-blue-600 text-white">
                <Sparkles className="w-3 h-3 mr-1" />
                Most Popular
              </Badge>
            </div>
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-2xl">Full Platform Access</CardTitle>
              <CardDescription className="text-base">
                Complete vehicle threat analysis solution
              </CardDescription>
              <div className="pt-4">
                <div className="text-3xl font-bold text-slate-900">From $29/mo</div>
                <div className="text-sm text-slate-500">Start with a free trial</div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <h4 className="font-semibold text-slate-900">Everything in Community, plus:</h4>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600 font-medium">AI-powered video analysis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600 font-medium">License plate detection & OCR</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600 font-medium">Threat pattern recognition</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600 font-medium">PDF report generation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600 font-medium">Advanced analytics dashboard</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <span className="text-slate-600 font-medium">Priority processing & support</span>
                  </li>
                </ul>
              </div>
              <Link href="/register">
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700" 
                  size="lg"
                  data-testid="button-start-trial"
                >
                  Start Free Trial
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <p className="text-xs text-slate-500 text-center">
                Choose your plan after creating your account
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Already have an account */}
        <div className="text-center mt-12">
          <p className="text-slate-600">
            Already have an account?{" "}
            <Link href="/login">
              <a className="text-blue-600 hover:text-blue-700 font-medium" data-testid="link-login">
                Sign in
              </a>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
