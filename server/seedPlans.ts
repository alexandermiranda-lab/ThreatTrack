import { storage } from "./storage";

// Seed the database with initial subscription plans
export async function seedSubscriptionPlans() {
  const plans = await storage.getAllSubscriptionPlans();
  
  if (plans.length > 0) {
    console.log("Subscription plans already seeded");
    return;
  }

  console.log("Seeding subscription plans...");

  // Starter Plan - Entry Level (5 videos max)
  await storage.createSubscriptionPlan({
    name: "starter",
    displayName: "Starter",
    description: "Perfect for individuals or small teams getting started with AI-powered threat analysis",
    priceMonthly: 2900, // $29/month
    priceYearly: 29000, // $290/year (save $58)
    videoLimit: 5, // 5 videos per month
    features: [
      "5 video analyses per month",
      "AI-powered vehicle detection",
      "License plate recognition",
      "Threat analysis & reporting",
      "PDF report generation",
      "Video metadata tagging",
      "Email support",
    ],
    allowCustomThreatSettings: false,
    allowAdvancedAnalytics: false,
    allowApiAccess: false,
    priorityProcessing: false,
    isActive: true,
    sortOrder: 1,
  });

  // Professional Plan - Mid Tier
  await storage.createSubscriptionPlan({
    name: "professional",
    displayName: "Professional",
    description: "Ideal for security professionals and businesses requiring regular surveillance analysis",
    priceMonthly: 7900, // $79/month
    priceYearly: 79000, // $790/year (save $158)
    videoLimit: 50, // 50 videos per month
    features: [
      "50 video analyses per month",
      "AI-powered vehicle detection",
      "License plate recognition",
      "Advanced threat pattern detection",
      "Custom threat sensitivity controls",
      "Advanced analytics dashboard",
      "PDF report generation",
      "Video metadata tagging",
      "Priority email support",
      "API access (coming soon)",
    ],
    allowCustomThreatSettings: true,
    allowAdvancedAnalytics: true,
    allowApiAccess: false,
    priorityProcessing: true,
    isActive: true,
    sortOrder: 2,
  });

  // Enterprise Plan - Unlimited
  await storage.createSubscriptionPlan({
    name: "enterprise",
    displayName: "Enterprise",
    description: "For large organizations requiring unlimited analysis and dedicated support",
    priceMonthly: 19900, // $199/month
    priceYearly: 199000, // $1990/year (save $398)
    videoLimit: -1, // Unlimited
    features: [
      "Unlimited video analyses",
      "AI-powered vehicle detection",
      "License plate recognition",
      "Advanced threat pattern detection",
      "Custom threat sensitivity controls",
      "Advanced analytics dashboard",
      "Priority processing queue",
      "PDF report generation",
      "Video metadata tagging",
      "Priority support with dedicated account manager",
      "Full API access",
      "Custom integrations",
      "White-label options",
    ],
    allowCustomThreatSettings: true,
    allowAdvancedAnalytics: true,
    allowApiAccess: true,
    priorityProcessing: true,
    isActive: true,
    sortOrder: 3,
  });

  console.log("Subscription plans seeded successfully!");
}
