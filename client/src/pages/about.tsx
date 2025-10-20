import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Target, Users, Award } from "lucide-react";

export default function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-background via-background to-primary/5">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="mb-4">
              <Shield className="w-3.5 h-3.5 mr-1.5" />
              About Us
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-bold mb-6">
              Intelligence-Grade<br />Surveillance Analysis
            </h1>
            <p className="text-xl text-muted-foreground">
              Built by security professionals, for security professionals. Our platform brings
              military-grade threat detection capabilities to civilian security operations.
            </p>
          </div>
        </section>

        {/* Mission Section */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold mb-6">Our Mission</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p>
                    VehicleThreat Intelligence Platform was founded with a singular mission: to democratize
                    access to advanced surveillance analysis tools that were previously only available to
                    government intelligence agencies.
                  </p>
                  <p>
                    Our team of former intelligence analysts, AI researchers, and security professionals
                    has developed a platform that combines cutting-edge artificial intelligence with
                    proven counter-surveillance methodologies.
                  </p>
                  <p>
                    We believe that private security firms, law enforcement agencies, and enterprises
                    deserve the same level of threat detection capabilities used by national defense
                    organizations.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Shield className="w-12 h-12 text-primary mx-auto mb-4" />
                    <p className="text-3xl font-bold mb-2">1000+</p>
                    <p className="text-sm text-muted-foreground">Security Professionals</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Target className="w-12 h-12 text-primary mx-auto mb-4" />
                    <p className="text-3xl font-bold mb-2">50K+</p>
                    <p className="text-sm text-muted-foreground">Threats Detected</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Users className="w-12 h-12 text-primary mx-auto mb-4" />
                    <p className="text-3xl font-bold mb-2">200+</p>
                    <p className="text-sm text-muted-foreground">Organizations</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Award className="w-12 h-12 text-primary mx-auto mb-4" />
                    <p className="text-3xl font-bold mb-2">99.9%</p>
                    <p className="text-sm text-muted-foreground">Uptime SLA</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12">Our Values</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-lg mb-3">Security First</h3>
                  <p className="text-sm text-muted-foreground">
                    Your data is encrypted end-to-end and stored with military-grade security protocols.
                    We never share or sell your surveillance data.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-lg mb-3">Accuracy & Precision</h3>
                  <p className="text-sm text-muted-foreground">
                    Our AI models are continuously trained on real-world data to ensure the highest
                    accuracy in vehicle detection and threat assessment.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-lg mb-3">Transparency</h3>
                  <p className="text-sm text-muted-foreground">
                    We provide detailed confidence scores, detection metadata, and clear threat level
                    explanations for every analysis.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6">Built by Experts</h2>
            <p className="text-lg text-muted-foreground mb-12">
              Our team combines decades of experience in intelligence analysis, computer vision,
              and cybersecurity to deliver the most advanced threat detection platform available.
            </p>
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground italic">
                    "We built this platform to solve the surveillance analysis challenges we faced
                    during our time in intelligence operations. The tools available to civilian
                    organizations simply weren't good enough."
                  </p>
                  <p className="text-sm font-semibold mt-4">— Founding Team</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
