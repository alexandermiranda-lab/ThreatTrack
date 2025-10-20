import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, CheckCircle, XCircle, Clock } from "lucide-react";
import type { UserSubscription, User, SubscriptionPlan } from "@shared/schema";
import { format } from "date-fns";

type SubscriptionWithDetails = UserSubscription & {
  user: User;
  plan: SubscriptionPlan;
};

export default function SubscriptionsPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: subscriptions = [], isLoading } = useQuery<SubscriptionWithDetails[]>({
    queryKey: ["/api/admin/subscriptions"],
  });

  const filteredSubscriptions = subscriptions.filter((sub) => {
    const search = searchQuery.toLowerCase();
    return (
      sub.user.email?.toLowerCase().includes(search) ||
      sub.user.firstName?.toLowerCase().includes(search) ||
      sub.user.lastName?.toLowerCase().includes(search) ||
      sub.plan.name.toLowerCase().includes(search)
    );
  });

  const activeSubscriptions = subscriptions.filter((s) => s.status === "active");
  const trialSubscriptions = subscriptions.filter((s) => s.status === "trialing");
  const canceledSubscriptions = subscriptions.filter((s) => s.status === "canceled");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle className="w-3 h-3 mr-1" />
            Active
          </Badge>
        );
      case "trialing":
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />
            Trial
          </Badge>
        );
      case "canceled":
        return (
          <Badge variant="outline">
            <XCircle className="w-3 h-3 mr-1" />
            Canceled
          </Badge>
        );
      case "past_due":
        return <Badge variant="destructive">Past Due</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-subscriptions-title">
          Subscription Management
        </h1>
        <p className="text-muted-foreground">
          Monitor and manage user subscriptions
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-active-count">
              {activeSubscriptions.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Currently active paying users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Trial Subscriptions</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-trial-count">
              {trialSubscriptions.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Users in trial period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Canceled</CardTitle>
            <XCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-canceled-count">
              {canceledSubscriptions.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Canceled subscriptions
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <div>
            <CardTitle>All Subscriptions</CardTitle>
            <CardDescription>
              {filteredSubscriptions.length} of {subscriptions.length} subscriptions
            </CardDescription>
          </div>
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by user or plan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
              data-testid="input-search-subscriptions"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading subscriptions...
            </div>
          ) : filteredSubscriptions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery ? "No subscriptions found" : "No subscriptions yet"}
            </div>
          ) : (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Next Billing</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubscriptions.map((sub) => (
                    <TableRow key={sub.id} data-testid={`row-subscription-${sub.id}`}>
                      <TableCell className="font-medium">
                        {sub.user.firstName} {sub.user.lastName}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {sub.user.email}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{sub.plan.name}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(sub.status)}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(sub.currentPeriodStart), "MMM d, yyyy")} -{" "}
                        {format(new Date(sub.currentPeriodEnd), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {sub.status === "active" && !sub.cancelAtPeriodEnd
                          ? format(new Date(sub.currentPeriodEnd), "MMM d, yyyy")
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${(sub.plan.priceMonthly / 100).toFixed(2)}/mo
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
