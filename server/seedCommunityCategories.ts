import { db } from "./db";
import { communityCategories, type InsertCommunityCategory } from "@shared/schema";
import { eq } from "drizzle-orm";

const DEFAULT_CATEGORIES: Omit<InsertCommunityCategory, 'id' | 'postCount' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: "Counter-Intelligence Education",
    slug: "counter-intelligence-education",
    description: "Learn surveillance detection, counter-surveillance tactics, and threat awareness strategies. Educational guides and resources for staying safe.",
    isPublic: true,
    sortOrder: 1,
    isActive: true,
  },
  {
    name: "Threat Alerts",
    slug: "threat-alerts",
    description: "Community-driven threat notifications and warnings. Share time-sensitive information about suspicious vehicles, patterns, or behaviors.",
    isPublic: false,
    sortOrder: 2,
    isActive: true,
  },
  {
    name: "General Discussion",
    slug: "general-discussion",
    description: "Open forum for community members to discuss vehicle threat analysis, share experiences, and connect with others.",
    isPublic: false,
    sortOrder: 3,
    isActive: true,
  },
  {
    name: "Questions & Answers",
    slug: "questions-answers",
    description: "Get help from the community. Ask questions about the platform, threat analysis techniques, or investigation strategies.",
    isPublic: true,
    sortOrder: 4,
    isActive: true,
  },
  {
    name: "Best Practices",
    slug: "best-practices",
    description: "Proven strategies, techniques, and workflows for effective vehicle threat analysis and investigation management.",
    isPublic: true,
    sortOrder: 5,
    isActive: true,
  },
  {
    name: "Feature Requests",
    slug: "feature-requests",
    description: "Suggest new features, improvements, or changes to the platform. Help shape the future of the community.",
    isPublic: true,
    sortOrder: 6,
    isActive: true,
  },
];

export async function seedCommunityCategories() {
  console.log("Seeding community categories...");

  try {
    for (const category of DEFAULT_CATEGORIES) {
      const [existing] = await db
        .select()
        .from(communityCategories)
        .where(eq(communityCategories.slug, category.slug))
        .limit(1);

      if (!existing) {
        await db.insert(communityCategories).values(category);
        console.log(`  ✓ Created category: ${category.name}`);
      } else {
        console.log(`  - Category already exists: ${category.name}`);
      }
    }

    console.log("Community categories seeded successfully!");
  } catch (error) {
    console.error("Error seeding community categories:", error);
  }
}
