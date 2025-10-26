import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, Users, Plus, Lock } from "lucide-react";
import { Link } from "wouter";

interface CommunityCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  postCount: number;
  isPublic: boolean;
  isActive: boolean;
}

interface CommunityPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  postType: string;
  visibility: string;
  isPinned: boolean;
  isLocked: boolean;
  isFeatured: boolean;
  viewCount: number;
  commentCount: number;
  upvoteCount: number;
  downvoteCount: number;
  categoryId: string;
  authorId: string;
  createdAt: string;
}

export default function CommunityPortalPage() {
  const { data: categories, isLoading: categoriesLoading } = useQuery<CommunityCategory[]>({
    queryKey: ['/api/community/categories'],
  });

  const { data: recentPosts, isLoading: postsLoading } = useQuery<CommunityPost[]>({
    queryKey: ['/api/community/posts'],
  });

  if (categoriesLoading || postsLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  const activeCategories = categories?.filter(c => c.isActive) || [];

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-portal-title">Community Portal</h1>
          <p className="text-muted-foreground mt-1">
            Counter-intelligence education, threat alerts, and community discussions
          </p>
        </div>
      </div>

      {/* Categories Grid */}
      <div>
        <h2 className="text-2xl font-semibold mb-4">Categories</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeCategories.map((category) => (
            <Card 
              key={category.id} 
              className="hover-elevate transition-all"
              data-testid={`card-category-${category.slug}`}
            >
              <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      {category.name}
                      {!category.isPublic && (
                        <Lock className="w-4 h-4 text-muted-foreground" />
                      )}
                    </CardTitle>
                  </div>
                  <CardDescription className="line-clamp-2">
                    {category.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <MessageSquare className="w-4 h-4" />
                      <span data-testid={`text-post-count-${category.slug}`}>
                        {category.postCount} posts
                      </span>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {category.isPublic ? 'Public' : 'Members Only'}
                    </Badge>
                  </div>
                </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Posts */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold">Recent Discussions</h2>
        </div>
        
        {recentPosts && recentPosts.length > 0 ? (
          <div className="space-y-3">
            {recentPosts.slice(0, 10).map((post) => (
              <Card 
                key={post.id} 
                className="hover-elevate transition-all"
                data-testid={`card-post-${post.id}`}
              >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {post.isPinned && (
                            <Badge variant="default" className="text-xs">
                              Pinned
                            </Badge>
                          )}
                          {post.isFeatured && (
                            <Badge variant="default" className="text-xs bg-yellow-600">
                              Featured
                            </Badge>
                          )}
                          {post.isLocked && (
                            <Lock className="w-3 h-3 text-muted-foreground" />
                          )}
                          <Badge variant="outline" className="text-xs capitalize">
                            {post.postType.replace('_', ' ')}
                          </Badge>
                        </div>
                        <CardTitle className="text-base" data-testid={`text-post-title-${post.id}`}>
                          {post.title}
                        </CardTitle>
                        {post.excerpt && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {post.excerpt}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        <span data-testid={`text-comment-count-${post.id}`}>
                          {post.commentCount}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        <span data-testid={`text-view-count-${post.id}`}>
                          {post.viewCount} views
                        </span>
                      </div>
                      <div className="flex items-center gap-1" data-testid={`text-votes-${post.id}`}>
                        ↑ {post.upvoteCount} ↓ {post.downvoteCount}
                      </div>
                      <span className="ml-auto">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <MessageSquare className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                No posts yet. Community discussions coming soon!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
