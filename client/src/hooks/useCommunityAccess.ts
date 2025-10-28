import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect } from "react";

type MembershipStatus = {
  isMember: boolean;
  status?: 'pending' | 'approved' | 'denied';
  requestedAt?: string;
  approvedAt?: string;
};

export function useCommunityAccess() {
  const [location, setLocation] = useLocation();

  const { data: membership, isLoading, error } = useQuery<MembershipStatus>({
    queryKey: ['/api/community/membership/status']
  });

  useEffect(() => {
    if (!isLoading && membership) {
      // Only redirect if we're not already on the join page
      const isOnJoinPage = location.startsWith('/community/join');
      
      // If not a member or membership is pending/denied, redirect to join page
      if (!isOnJoinPage && (!membership.isMember || membership.status !== 'approved')) {
        setLocation('/community/join');
      }
    }
  }, [isLoading, membership, location, setLocation]);

  return {
    isLoading,
    isMember: membership?.isMember ?? false,
    status: membership?.status,
    canAccess: membership?.status === 'approved',
    error
  };
}
