import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Users, Shield, TrendingUp, CheckCircle, Clock, XCircle } from "lucide-react";
import { useLocation } from "wouter";

export default function CommunityJoinPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: statusData, isLoading: statusLoading } = useQuery<{
    status: string;
    membership: any;
  }>({
    queryKey: ["/api/community/membership/status"],
  });

  const requestMembership = useMutation({
    mutationFn: () => apiRequest("/api/community/membership", "POST", {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/membership/status"] });
      toast({
        title: "Request Submitted",
        description: "Your request to join the Community Intelligence program has been submitted for review.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit your request. Please try again.",
        variant: "destructive",
      });
    },
  });

  const membershipStatus = statusData?.status;
  const membership = statusData?.membership;

  const handleRequestJoin = () => {
    requestMembership.mutate();
  };

  const handleGoToCommunity = () => {
    setLocation("/community");
  };

  if (statusLoading) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="text-center text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Community Intelligence Program</h1>
        <p className="text-muted-foreground">
          Join our collaborative intelligence network to share insights and enhance threat detection
        </p>
      </div>

      {membershipStatus === 'approved' && (
        <Alert className="mb-6 border-primary">
          <CheckCircle className="h-4 w-4 text-primary" />
          <AlertDescription className="flex items-center justify-between">
            <span>You are an approved member of the Community Intelligence program.</span>
            <Button 
              size="sm" 
              onClick={handleGoToCommunity}
              data-testid="button-go-to-community"
            >
              Go to Community
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {membershipStatus === 'pending' && (
        <Alert className="mb-6">
          <Clock className="h-4 w-4" />
          <AlertDescription>
            Your request to join the Community Intelligence program is pending review. You'll be notified once approved.
          </AlertDescription>
        </Alert>
      )}

      {membershipStatus === 'denied' && (
        <Alert className="mb-6 border-destructive">
          <XCircle className="h-4 w-4 text-destructive" />
          <AlertDescription>
            Your previous request was not approved.
            {membership?.reviewNotes && (
              <span className="block mt-2 text-sm">
                <strong>Reason:</strong> {membership.reviewNotes}
              </span>
            )}
            <span className="block mt-2 text-sm">You may submit a new request to be reconsidered.</span>
          </AlertDescription>
        </Alert>
      )}

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>About the Program</CardTitle>
          <CardDescription>
            The Community Intelligence program enables collaborative threat detection through shared analysis and insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <Users className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">Collaborative Intelligence</h3>
              <p className="text-sm text-muted-foreground">
                Share and access vehicle threat analyses from other community members to enhance your investigations
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">Privacy Controls</h3>
              <p className="text-sm text-muted-foreground">
                Maintain full control over what data you share with granular privacy settings for each analysis
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <TrendingUp className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">Enhanced Detection</h3>
              <p className="text-sm text-muted-foreground">
                Leverage community threat patterns and validated detections to improve your own analysis accuracy
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Membership Tiers</CardTitle>
          <CardDescription>
            Choose your level of participation in the community
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">Observer</Badge>
              <span className="text-sm text-muted-foreground">Default tier</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Browse community-shared analyses, view threat patterns, and reference data in your investigations
            </p>
          </div>

          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Badge>Contributor</Badge>
              <span className="text-sm text-muted-foreground">Elevated access</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Share your own analyses, participate in discussions, and contribute to the community threat registry
            </p>
          </div>

          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="default">Validator</Badge>
              <span className="text-sm text-muted-foreground">Expert tier</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Validate threat assessments, mentor other members, and help maintain data quality standards
            </p>
          </div>
        </CardContent>
      </Card>

      {membershipStatus !== 'approved' && (
        <div className="mt-6 flex justify-center">
          <Button
            size="lg"
            onClick={handleRequestJoin}
            disabled={requestMembership.isPending || membershipStatus === 'pending'}
            data-testid="button-join-community"
          >
            {requestMembership.isPending ? "Submitting..." : 
             membershipStatus === 'pending' ? "Request Pending" :
             membershipStatus === 'denied' ? "Request to Join Again" :
             "Request to Join Community"}
          </Button>
        </div>
      )}
    </div>
  );
}
