import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle, Users, Clock, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type MembershipRequest = {
  id: string;
  userId: string;
  status: 'pending' | 'approved' | 'denied';
  role: string;
  requestedAt: string;
  approvedAt?: string;
  approvedBy?: string;
  reviewNotes?: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
};

export default function CommunityMembershipPage() {
  const { toast } = useToast();
  const [selectedRequest, setSelectedRequest] = useState<MembershipRequest | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'deny' | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");

  // Fetch pending requests
  const { data: requests = [], isLoading } = useQuery<MembershipRequest[]>({
    queryKey: ["/api/admin/community/membership-requests"],
  });

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: 'approved' | 'denied'; notes?: string }) => {
      return await apiRequest(`/api/admin/community/membership/${id}`, "PATCH", {
        status,
        notes: notes || undefined
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/community/membership-requests"] });
      toast({
        title: variables.status === 'approved' ? "Request Approved" : "Request Denied",
        description: `Membership request has been ${variables.status}.`,
      });
      setSelectedRequest(null);
      setReviewAction(null);
      setReviewNotes("");
    },
    onError: () => {
      toast({
        title: "Review Failed",
        description: "Unable to process membership request. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleReviewClick = (request: MembershipRequest, action: 'approve' | 'deny') => {
    setSelectedRequest(request);
    setReviewAction(action);
  };

  const handleConfirmReview = () => {
    if (selectedRequest && reviewAction) {
      const status = reviewAction === 'approve' ? 'approved' : 'denied';
      reviewMutation.mutate({
        id: selectedRequest.id,
        status,
        notes: reviewNotes.trim() || undefined
      });
    }
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const reviewedRequests = requests.filter(r => r.status !== 'pending');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
          <p className="text-sm text-muted-foreground">Loading membership requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2" data-testid="heading-membership-requests">Community Membership Requests</h1>
        <p className="text-muted-foreground">
          Review and manage community membership requests
        </p>
      </div>

      {/* Pending Requests */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Pending Requests ({pendingRequests.length})
          </CardTitle>
          <CardDescription>
            Users waiting for approval to join the Community Intelligence Program
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingRequests.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="text-no-pending">
              No pending membership requests
            </div>
          ) : (
            <div className="space-y-4">
              {pendingRequests.map((request) => (
                <Card key={request.id} className="hover-elevate" data-testid={`card-request-${request.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
                            <Users className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold" data-testid={`text-user-name-${request.id}`}>
                              {request.user.firstName} {request.user.lastName}
                            </h3>
                            <p className="text-sm text-muted-foreground" data-testid={`text-user-email-${request.id}`}>
                              {request.user.email}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="w-4 h-4" />
                          <span data-testid={`text-requested-time-${request.id}`}>
                            Requested {formatDistanceToNow(new Date(request.requestedAt), { addSuffix: true })}
                          </span>
                        </div>
                        <Badge variant="outline" data-testid={`badge-role-${request.id}`}>
                          Role: {request.role}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleReviewClick(request, 'approve')}
                          disabled={reviewMutation.isPending}
                          data-testid={`button-approve-${request.id}`}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleReviewClick(request, 'deny')}
                          disabled={reviewMutation.isPending}
                          data-testid={`button-deny-${request.id}`}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Deny
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reviewed Requests */}
      {reviewedRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Recent Reviews ({reviewedRequests.length})
            </CardTitle>
            <CardDescription>
              Previously reviewed membership requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {reviewedRequests.slice(0, 10).map((request) => (
                <div key={request.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border" data-testid={`card-reviewed-${request.id}`}>
                  <div className="flex-1">
                    <p className="font-medium" data-testid={`text-reviewed-user-${request.id}`}>
                      {request.user.firstName} {request.user.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {request.user.email}
                    </p>
                    {request.reviewNotes && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Notes: {request.reviewNotes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {request.approvedAt && (
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(request.approvedAt), { addSuffix: true })}
                      </span>
                    )}
                    <Badge
                      variant={request.status === 'approved' ? 'default' : 'outline'}
                      data-testid={`badge-status-${request.id}`}
                    >
                      {request.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Review Confirmation Dialog */}
      <AlertDialog open={!!selectedRequest && !!reviewAction} onOpenChange={(open) => {
        if (!open) {
          setSelectedRequest(null);
          setReviewAction(null);
          setReviewNotes("");
        }
      }}>
        <AlertDialogContent data-testid="dialog-review-confirmation">
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="text-dialog-title">
              {reviewAction === 'approve' ? 'Approve' : 'Deny'} Membership Request
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedRequest && (
                <>
                  You are about to {reviewAction} the membership request from{' '}
                  <strong>{selectedRequest.user.firstName} {selectedRequest.user.lastName}</strong>.
                  {reviewAction === 'approve'
                    ? ' They will gain access to the Community Intelligence Program.'
                    : ' They will be notified that their request was denied.'}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3 my-4">
            <Label htmlFor="review-notes">Review Notes (Optional)</Label>
            <Textarea
              id="review-notes"
              placeholder="Add any notes about this decision..."
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              rows={3}
              data-testid="textarea-review-notes"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-review">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmReview}
              disabled={reviewMutation.isPending}
              data-testid="button-confirm-review"
            >
              {reviewMutation.isPending ? 'Processing...' : `Confirm ${reviewAction === 'approve' ? 'Approval' : 'Denial'}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
