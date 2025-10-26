import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, Lock, ArrowRight, Users } from "lucide-react";
import { Link } from "wouter";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";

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

export default function PublicCommunityPortal() {
  const { isAuthenticated } = useAuth();
  
  const { data: categories, isLoading: categoriesLoading } = useQuery<CommunityCategory[]>({
    queryKey: ['/api/community/categories'],
  });

  const { data: recentPosts, isLoading: postsLoading } = useQuery<CommunityPost[]>({
    queryKey: ['/api/community/posts'],
  });

  if (categoriesLoading || postsLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1">
          <div className="container mx-auto p-6 space-y-6">
            <Skeleton className="h-32 w-full" />
            <div className="grid md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const publicCategories = categories?.filter(c => c.isActive && c.isPublic) || [];
  const memberCategories = categories?.filter(c => c.isActive && !c.isPublic) || [];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative bg-gradient-to-br from-background via-background to-primary/5 py-16 px-4 sm:px-6 lg:px-8 border-b">
          <div className="max-w-5xl mx-auto text-center space-y-6">
            <Badge variant="secondary" className="text-sm px-4 py-1.5" data-testid="badge-community">
              <Users className="w-3.5 h-3.5 mr-1.5" />
              Community Intelligence Portal
            </Badge>
            
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight" data-testid="text-portal-title">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                Counter-Intelligence
              </span>
              <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/70">
                Community Hub
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
              Join security professionals, researchers, and counter-surveillance experts in discussing threat intelligence, best practices, and emerging patterns.
            </p>

            {!isAuthenticated && (
              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <Button size="lg" asChild data-testid="button-join-community">
                  <Link href="/register">
                    Join the Community
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild data-testid="button-signin">
                  <Link href="/login">
                    Sign In
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </section>

        <div className="container mx-auto p-6 sm:p-8 space-y-12 max-w-6xl">
          {/* Public Categories */}
          {publicCategories.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">Public Discussions</h2>
                <p className="text-muted-foreground">
                  Browse community discussions on counter-intelligence and threat analysis
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {publicCategories.map((category) => (
                  <Card 
                    key={category.id} 
                    className="hover-elevate transition-all"
                    data-testid={`card-category-${category.slug}`}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">{category.name}</CardTitle>
                        <Badge variant="secondary" className="text-xs">Public</Badge>
                      </div>
                      <CardDescription className="line-clamp-2">
                        {category.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MessageSquare className="w-4 h-4" />
                          <span data-testid={`text-post-count-${category.slug}`}>
                            {category.postCount} posts
                          </span>
                        </div>
                        {isAuthenticated ? (
                          <Button variant="ghost" size="sm" asChild data-testid={`button-view-${category.slug}`}>
                            <Link href={`/community/category/${category.slug}`}>
                              View <ArrowRight className="w-4 h-4 ml-1" />
                            </Link>
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" asChild data-testid={`button-login-view-${category.slug}`}>
                            <Link href="/login">
                              Login to View <ArrowRight className="w-4 h-4 ml-1" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Member-Only Categories */}
          {memberCategories.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">Member-Only Categories</h2>
                <p className="text-muted-foreground">
                  Exclusive discussions for verified community members
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {memberCategories.map((category) => (
                  <Card 
                    key={category.id} 
                    className="hover-elevate transition-all border-primary/20"
                    data-testid={`card-category-${category.slug}`}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg flex items-center gap-2">
                          {category.name}
                          <Lock className="w-4 h-4 text-primary" />
                        </CardTitle>
                        <Badge variant="default" className="text-xs">Members</Badge>
                      </div>
                      <CardDescription className="line-clamp-2">
                        {category.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MessageSquare className="w-4 h-4" />
                          <span>{category.postCount} posts</span>
                        </div>
                        {isAuthenticated ? (
                          <Button variant="ghost" size="sm" asChild data-testid={`button-view-${category.slug}`}>
                            <Link href={`/community/category/${category.slug}`}>
                              View <ArrowRight className="w-4 h-4 ml-1" />
                            </Link>
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" asChild data-testid={`button-join-view-${category.slug}`}>
                            <Link href="/register">
                              Join to Access <ArrowRight className="w-4 h-4 ml-1" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Recent Discussions */}
          {recentPosts && recentPosts.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">Recent Discussions</h2>
                <p className="text-muted-foreground">
                  Latest community posts and conversations
                </p>
              </div>
              
              <div className="space-y-3">
                {recentPosts.slice(0, 5).map((post) => {
                  const category = categories?.find(c => c.id === post.categoryId);
                  
                  return (
                    <Card 
                      key={post.id} 
                      className="hover-elevate"
                      data-testid={`card-post-${post.id}`}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs">
                                {category?.name || 'General'}
                              </Badge>
                              {post.isPinned && (
                                <Badge variant="secondary" className="text-xs">Pinned</Badge>
                              )}
                              {!category?.isPublic && (
                                <Lock className="w-3 h-3 text-muted-foreground" />
                              )}
                            </div>
                            <CardTitle className="text-base mb-1 truncate">
                              {post.title}
                            </CardTitle>
                            <CardDescription className="line-clamp-2">
                              {post.excerpt}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <div className="flex items-center gap-4">
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-4 h-4" />
                              {post.commentCount}
                            </span>
                            <span>{post.viewCount} views</span>
                          </div>
                          {isAuthenticated ? (
                            <Button variant="ghost" size="sm" asChild data-testid={`button-read-${post.id}`}>
                              <Link href={`/community/post/${post.slug}`}>
                                Read More <ArrowRight className="w-4 h-4 ml-1" />
                              </Link>
                            </Button>
                          ) : (
                            <Button variant="ghost" size="sm" asChild data-testid={`button-login-read-${post.id}`}>
                              <Link href="/login">
                                Login to Read <ArrowRight className="w-4 h-4 ml-1" />
                              </Link>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {!isAuthenticated && (
                <Card className="mt-6 bg-primary/5 border-primary/20">
                  <CardHeader>
                    <CardTitle>Join Our Community</CardTitle>
                    <CardDescription>
                      Create an account to participate in discussions, share insights, and connect with security professionals worldwide.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button asChild data-testid="button-signup-footer">
                      <Link href="/register">
                        Get Started Free
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Empty State */}
          {(!recentPosts || recentPosts.length === 0) && (
            <Card>
              <CardHeader>
                <CardTitle>No Posts Yet</CardTitle>
                <CardDescription>
                  Be the first to start a discussion in the community!
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild data-testid="button-join-start">
                  <Link href="/register">
                    Join to Post
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
