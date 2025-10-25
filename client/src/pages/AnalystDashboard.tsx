import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  UserCheck,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Eye,
} from "lucide-react";
import { format } from "date-fns";

export default function AnalystDashboard() {
  const { toast } = useToast();
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [responseDialog, setResponseDialog] = useState(false);
  const [analystResponse, setAnalystResponse] = useState("");
  const [analystFindings, setAnalystFindings] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [requestStatus, setRequestStatus] = useState("in_progress");

  // Fetch all analyst review requests
  const { data: allRequests, isLoading } = useQuery<any[]>({
    queryKey: ["/api/analyst-review-requests"],
  });

  // Fetch requests assigned to me
  const { data: myRequests } = useQuery<any[]>({
    queryKey: ["/api/analyst-review-requests/assigned-to-me"],
  });

  // Update request mutation
  const updateRequestMutation = useMutation({
    mutationFn: async () => {
      if (!selectedRequest) throw new Error("No request selected");

      return await apiRequest(`/api/analyst-review-requests/${selectedRequest.id}`, "PATCH", {
        status: requestStatus,
        analystResponse: analystResponse.trim() || undefined,
        analystFindings: analystFindings.trim() || undefined,
        recommendations: recommendations.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analyst-review-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analyst-review-requests/assigned-to-me"] });
      toast({
        title: "Request Updated",
        description: "Analyst review request has been updated successfully.",
      });
      setResponseDialog(false);
      setSelectedRequest(null);
      setAnalystResponse("");
      setAnalystFindings("");
      setRecommendations("");
      setRequestStatus("in_progress");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update request",
        variant: "destructive",
      });
    },
  });

  const handleOpenResponse = (request: any) => {
    setSelectedRequest(request);
    setAnalystResponse(request.analystResponse || "");
    setAnalystFindings(request.analystFindings || "");
    setRecommendations(request.recommendations || "");
    setRequestStatus(request.status || "in_progress");
    setResponseDialog(true);
  };

  const pendingRequests = allRequests?.filter(req => req.status === "pending") || [];
  const assignedRequests = myRequests || [];
  const completedRequests = allRequests?.filter(req => req.status === "completed") || [];

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed":
        return "default";
      case "in_progress":
        return "secondary";
      case "assigned":
        return "outline";
      default:
        return "secondary";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-4 h-4" />;
      case "in_progress":
        return <Clock className="w-4 h-4" />;
      case "pending":
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center">
                  <UserCheck className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold" data-testid="text-analyst-dashboard-title">
                    Threat Analyst Dashboard
                  </h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    Review and respond to analyst review requests
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Pending Requests</p>
                    <p className="text-2xl font-bold">{pendingRequests.length}</p>
                  </div>
                  <AlertCircle className="w-8 h-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Assigned to Me</p>
                    <p className="text-2xl font-bold">{assignedRequests.length}</p>
                  </div>
                  <Clock className="w-8 h-8 text-primary" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="text-2xl font-bold">{completedRequests.length}</p>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Tabs for different request categories */}
        <Tabs defaultValue="assigned" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="assigned" data-testid="tab-assigned">
              <Clock className="w-4 h-4 mr-2" />
              Assigned to Me ({assignedRequests.length})
            </TabsTrigger>
            <TabsTrigger value="pending" data-testid="tab-pending">
              <AlertCircle className="w-4 h-4 mr-2" />
              Pending ({pendingRequests.length})
            </TabsTrigger>
            <TabsTrigger value="completed" data-testid="tab-completed">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Completed ({completedRequests.length})
            </TabsTrigger>
          </TabsList>

          {/* Assigned Requests Tab */}
          <TabsContent value="assigned" className="space-y-4">
            {assignedRequests.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No requests assigned to you</p>
                </CardContent>
              </Card>
            ) : (
              assignedRequests.map((request) => (
                <Card key={request.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2">
                          {getStatusIcon(request.status)}
                          Request #{request.id.slice(-8)}
                        </CardTitle>
                        <CardDescription className="mt-2">
                          Submitted {format(new Date(request.createdAt), "MMM d, yyyy 'at' h:mm a")}
                        </CardDescription>
                      </div>
                      <Badge variant={getStatusVariant(request.status)}>
                        {request.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium mb-2">User Request:</p>
                      <p className="text-sm text-muted-foreground">{request.description}</p>
                    </div>

                    {request.analystResponse && (
                      <div className="border-t pt-4">
                        <p className="text-sm font-medium mb-2">Your Response:</p>
                        <p className="text-sm text-muted-foreground">{request.analystResponse}</p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button 
                        onClick={() => handleOpenResponse(request)}
                        className="gap-2"
                        data-testid={`button-respond-${request.id}`}
                      >
                        <MessageSquare className="w-4 h-4" />
                        {request.analystResponse ? "Update Response" : "Respond"}
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => window.open(`/analyses/${request.analysisId}`, '_blank')}
                        className="gap-2"
                        data-testid={`button-view-analysis-${request.id}`}
                      >
                        <Eye className="w-4 h-4" />
                        View Analysis
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Pending Requests Tab */}
          <TabsContent value="pending" className="space-y-4">
            {pendingRequests.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <CheckCircle2 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No pending requests</p>
                </CardContent>
              </Card>
            ) : (
              pendingRequests.map((request) => (
                <Card key={request.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2">
                          {getStatusIcon(request.status)}
                          Request #{request.id.slice(-8)}
                        </CardTitle>
                        <CardDescription className="mt-2">
                          Submitted {format(new Date(request.createdAt), "MMM d, yyyy 'at' h:mm a")}
                        </CardDescription>
                      </div>
                      <Badge variant={getStatusVariant(request.status)}>
                        {request.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium mb-2">User Request:</p>
                      <p className="text-sm text-muted-foreground">{request.description}</p>
                    </div>

                    <Button 
                      variant="outline"
                      onClick={() => window.open(`/analyses/${request.analysisId}`, '_blank')}
                      className="gap-2 w-full"
                      data-testid={`button-view-analysis-${request.id}`}
                    >
                      <Eye className="w-4 h-4" />
                      View Analysis
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Completed Requests Tab */}
          <TabsContent value="completed" className="space-y-4">
            {completedRequests.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No completed requests</p>
                </CardContent>
              </Card>
            ) : (
              completedRequests.map((request) => (
                <Card key={request.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2">
                          {getStatusIcon(request.status)}
                          Request #{request.id.slice(-8)}
                        </CardTitle>
                        <CardDescription className="mt-2">
                          Completed {format(new Date(request.updatedAt), "MMM d, yyyy 'at' h:mm a")}
                        </CardDescription>
                      </div>
                      <Badge variant={getStatusVariant(request.status)}>
                        COMPLETED
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium mb-2">User Request:</p>
                      <p className="text-sm text-muted-foreground">{request.description}</p>
                    </div>

                    {request.analystResponse && (
                      <div className="border-t pt-4">
                        <p className="text-sm font-medium mb-2">Response:</p>
                        <p className="text-sm text-muted-foreground">{request.analystResponse}</p>
                      </div>
                    )}

                    <Button 
                      variant="outline"
                      onClick={() => window.open(`/analyses/${request.analysisId}`, '_blank')}
                      className="gap-2 w-full"
                      data-testid={`button-view-analysis-${request.id}`}
                    >
                      <Eye className="w-4 h-4" />
                      View Analysis
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>

        {/* Response Dialog */}
        <Dialog open={responseDialog} onOpenChange={setResponseDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Respond to Review Request</DialogTitle>
              <DialogDescription>
                Provide your professional assessment and recommendations
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={requestStatus} onValueChange={setRequestStatus}>
                  <SelectTrigger data-testid="select-request-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="response">Analyst Response</Label>
                <Textarea
                  id="response"
                  placeholder="Provide your professional response to the user's request..."
                  value={analystResponse}
                  onChange={(e) => setAnalystResponse(e.target.value)}
                  rows={4}
                  data-testid="textarea-analyst-response"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="findings">Key Findings</Label>
                <Textarea
                  id="findings"
                  placeholder="Summarize key findings from your analysis..."
                  value={analystFindings}
                  onChange={(e) => setAnalystFindings(e.target.value)}
                  rows={4}
                  data-testid="textarea-analyst-findings"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="recommendations">Recommendations</Label>
                <Textarea
                  id="recommendations"
                  placeholder="Provide actionable recommendations..."
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  rows={4}
                  data-testid="textarea-analyst-recommendations"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setResponseDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => updateRequestMutation.mutate()} 
                disabled={updateRequestMutation.isPending}
                data-testid="button-submit-response"
              >
                {updateRequestMutation.isPending ? "Submitting..." : "Submit Response"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
