import { Link } from "wouter";
import { Shield, ExternalLink } from "lucide-react";

export function InternalFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-card mt-auto">
      <div className="px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Left side - Brand & Copyright */}
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-primary" />
              <div className="text-sm text-muted-foreground">
                © {currentYear} VehicleThreat Intelligence Platform. All rights reserved.
              </div>
            </div>

            {/* Right side - Links */}
            <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 text-sm">
              <a 
                href="https://whoisfollowingme.com/privacy" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                data-testid="link-privacy"
              >
                Privacy Policy
                <ExternalLink className="w-3 h-3" />
              </a>
              <a 
                href="https://whoisfollowingme.com/terms" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                data-testid="link-terms"
              >
                Terms of Service
                <ExternalLink className="w-3 h-3" />
              </a>
              <Link href="/shares">
                <span className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="link-secure-sharing">
                  Secure Sharing
                </span>
              </Link>
              <a 
                href="https://whoisfollowingme.com/support" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                data-testid="link-support"
              >
                Support
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-muted-foreground" data-testid="text-version">
                v1.0.0
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
