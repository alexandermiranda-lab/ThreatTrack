import { useQuery } from "@tanstack/react-query";
import type { UserWithSubscription } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading } = useQuery<UserWithSubscription>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.isAdmin || false,
  };
}
