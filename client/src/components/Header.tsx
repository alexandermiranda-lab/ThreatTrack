import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { LogoIcon } from "@/components/LogoIcon";

export function Header() {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const navigation = isAuthenticated
    ? [
        { name: "Dashboard", href: "/dashboard" },
        { name: "Upload", href: "/upload" },
        { name: "Intelligence Analysis", href: "/analyses" },
        { name: "Community", href: "/community/portal" },
      ]
    : [
        { name: "Features", href: "/features" },
        { name: "Pricing", href: "/pricing" },
        { name: "Community", href: "/community/portal" },
        { name: "About", href: "/about" },
        { name: "Contact", href: "/contact" },
      ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/">
              <div className="flex items-center gap-3 hover-elevate active-elevate-2 px-3 py-2 rounded-md -ml-3 cursor-pointer" data-testid="link-logo">
                <div className="h-10 w-10 flex items-center justify-center">
                  <LogoIcon className="h-8 w-8 text-foreground" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-lg leading-tight">VehicleThreat</span>
                  <span className="text-xs text-muted-foreground leading-tight">Intelligence Platform</span>
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation - Centered */}
          <nav className="hidden md:flex items-center gap-8 absolute left-1/2 transform -translate-x-1/2">
            {navigation.map((item) => (
              <Link key={item.name} href={item.href}>
                <span
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  data-testid={`nav-${item.name.toLowerCase()}`}
                >
                  {item.name}
                </span>
              </Link>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3 flex-shrink-0">
            {isAuthenticated ? (
              <Button asChild data-testid="button-dashboard-header">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild data-testid="button-signin-header">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild data-testid="button-getstarted-header">
                  <Link href="/pricing">Get Started</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" data-testid="button-mobile-menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px]">
            <div className="flex flex-col gap-6 mt-6">
              <div className="flex items-center gap-3 pb-4 border-b">
                <div className="h-10 w-10 flex items-center justify-center">
                  <LogoIcon className="h-8 w-8 text-foreground" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-base">VehicleThreat</span>
                  <span className="text-xs text-muted-foreground">Intelligence Platform</span>
                </div>
              </div>

              <nav className="flex flex-col gap-3">
                {navigation.map((item) => (
                  <Link key={item.name} href={item.href}>
                    <div
                      onClick={() => setIsOpen(false)}
                      className="text-sm font-medium py-2 px-3 rounded-md hover-elevate active-elevate-2 cursor-pointer"
                    >
                      {item.name}
                    </div>
                  </Link>
                ))}
              </nav>

              <div className="flex flex-col gap-2 pt-4 border-t">
                {isAuthenticated ? (
                  <Button asChild onClick={() => setIsOpen(false)}>
                    <Link href="/dashboard">Dashboard</Link>
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" asChild onClick={() => setIsOpen(false)}>
                      <Link href="/login">Sign In</Link>
                    </Button>
                    <Button asChild onClick={() => setIsOpen(false)}>
                      <Link href="/pricing">Get Started</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
