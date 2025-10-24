import { Link } from "wouter";
import { Shield, ExternalLink } from "lucide-react";

export function InternalFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-card mt-auto shrink-0 w-full">
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
            {/* Left side - Brand & Copyright */}
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <div className="text-muted-foreground">
                © {currentYear} Vehicle Threat Analysis. All rights reserved.
              </div>
            </div>

            {/* Right side - Links */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <a 
                href="https://whoisfollowingme.com/privacy" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                data-testid="link-privacy"
              >
                Privacy
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-muted-foreground/30">|</span>
              <a 
                href="https://whoisfollowingme.com/terms" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                data-testid="link-terms"
              >
                Terms
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-muted-foreground/30">|</span>
              <Link href="/shares">
                <span className="text-muted-foreground hover:text-primary transition-colors cursor-pointer" data-testid="link-secure-sharing">
                  Sharing
                </span>
              </Link>
              <span className="text-muted-foreground/30">|</span>
              <a 
                href="https://whoisfollowingme.com/support" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                data-testid="link-support"
              >
                Support
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-muted-foreground/30">|</span>
              <span className="text-muted-foreground font-mono text-xs" data-testid="text-version">
                v1.0.0
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
