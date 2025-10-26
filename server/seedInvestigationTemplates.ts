import { storage } from "./storage";

export async function seedInvestigationTemplates() {
  console.log("[InvestigationTemplates] Seeding default templates...");

  const templates = [
    {
      name: "Surveillance Detection Route",
      description: "Systematic analysis of potential surveillance along a specific route. Focuses on identifying patterns of vehicle appearances and suspicious behavior.",
      category: "surveillance_detection",
      icon: "route",
      isPublic: true,
      defaultPhases: [
        {
          name: "Initial Route Assessment",
          description: "Review all video footage and establish baseline route parameters",
          tasks: [
            "Document complete route timeline",
            "Identify all entry and exit points",
            "Map known camera positions",
            "Catalog all detected vehicles"
          ]
        },
        {
          name: "Pattern Identification",
          description: "Analyze vehicle appearances for suspicious patterns",
          tasks: [
            "Identify vehicles appearing multiple times",
            "Note temporal patterns (same times, days)",
            "Look for coordinated movements",
            "Cross-reference with threat registry"
          ]
        },
        {
          name: "Threat Classification",
          description: "Categorize identified threats by severity",
          tasks: [
            "Assign threat levels to suspicious vehicles",
            "Document evidence supporting classifications",
            "Identify high-priority targets for deeper analysis"
          ]
        },
        {
          name: "Counter-Surveillance Recommendations",
          description: "Develop actionable counter-measures",
          tasks: [
            "Document route vulnerabilities",
            "Recommend route modifications",
            "Suggest counter-surveillance tactics",
            "Plan follow-up surveillance detection runs"
          ]
        }
      ],
      defaultTactics: [
        {
          name: "Multiple Appearance Analysis",
          category: "pattern_analysis",
          description: "Identify vehicles that appear multiple times across different locations and times"
        },
        {
          name: "Temporal Pattern Detection",
          category: "pattern_analysis",
          description: "Look for vehicles appearing at consistent times or intervals suggesting coordinated surveillance"
        },
        {
          name: "Geographic Clustering",
          category: "surveillance_detection",
          description: "Identify vehicles that appear in multiple geographic clusters along the route"
        },
        {
          name: "Box Surveillance Detection",
          category: "surveillance_detection",
          description: "Look for evidence of box surveillance (vehicles positioned ahead, behind, and parallel)"
        }
      ],
      requiredEvidence: ["video_analysis", "note"]
    },
    {
      name: "Pattern of Life Analysis",
      description: "Comprehensive analysis of target vehicle behavior over time. Used to establish patterns of movement, identify associates, and predict future activity.",
      category: "pattern_analysis",
      icon: "timeline",
      isPublic: true,
      defaultPhases: [
        {
          name: "Data Collection",
          description: "Gather all available intelligence on target vehicle",
          tasks: [
            "Compile all video analyses featuring target",
            "Document locations and timestamps",
            "Collect contextual metadata",
            "Import community intelligence"
          ]
        },
        {
          name: "Behavioral Baseline",
          description: "Establish normal patterns of activity",
          tasks: [
            "Map typical routes and locations",
            "Identify time-of-day patterns",
            "Note day-of-week patterns",
            "Document vehicle occupants if visible"
          ]
        },
        {
          name: "Anomaly Detection",
          description: "Identify deviations from established patterns",
          tasks: [
            "Look for unusual routes or locations",
            "Note timing anomalies",
            "Identify potential counter-surveillance behavior",
            "Document suspicious associations"
          ]
        },
        {
          name: "Predictive Analysis",
          description: "Use patterns to predict future behavior",
          tasks: [
            "Model likely future locations",
            "Predict optimal surveillance windows",
            "Identify high-probability intercept points"
          ]
        }
      ],
      defaultTactics: [
        {
          name: "Route Frequency Mapping",
          category: "pattern_analysis",
          description: "Map and quantify how often target uses specific routes"
        },
        {
          name: "Time-Based Clustering",
          category: "pattern_analysis",
          description: "Group activities by time of day and day of week to identify patterns"
        },
        {
          name: "Associate Network Mapping",
          category: "network_mapping",
          description: "Identify other vehicles that frequently appear with target"
        },
        {
          name: "Behavioral Signature Analysis",
          category: "behavioral_analysis",
          description: "Look for distinctive driving patterns or behavior that can fingerprint the target"
        }
      ],
      requiredEvidence: ["video_analysis", "community_analysis", "note"]
    },
    {
      name: "Network Mapping Investigation",
      description: "Map relationships between multiple vehicles of interest. Used to identify organized surveillance teams or criminal networks.",
      category: "network_mapping",
      icon: "network",
      isPublic: true,
      defaultPhases: [
        {
          name: "Entity Identification",
          description: "Identify all entities (vehicles/persons) of interest",
          tasks: [
            "List all primary targets",
            "Identify potential associates",
            "Document known relationships",
            "Establish investigation scope"
          ]
        },
        {
          name: "Connection Mapping",
          description: "Document relationships and associations",
          tasks: [
            "Map co-appearances in same footage",
            "Identify coordinated movements",
            "Document meeting points",
            "Track communication patterns if visible"
          ]
        },
        {
          name: "Network Structure Analysis",
          description: "Identify key nodes and hierarchy",
          tasks: [
            "Identify leadership/coordinator vehicles",
            "Map support/follower vehicles",
            "Document command and control patterns",
            "Identify network vulnerabilities"
          ]
        },
        {
          name: "Disruption Planning",
          description: "Develop strategies to disrupt the network",
          tasks: [
            "Identify high-value targets",
            "Plan counter-surveillance operations",
            "Document network weaknesses",
            "Recommend intervention points"
          ]
        }
      ],
      defaultTactics: [
        {
          name: "Co-Appearance Analysis",
          category: "network_mapping",
          description: "Identify vehicles that frequently appear together across multiple analyses"
        },
        {
          name: "Temporal Correlation",
          category: "pattern_analysis",
          description: "Look for coordinated timing between different vehicles"
        },
        {
          name: "Hub Identification",
          category: "network_mapping",
          description: "Identify central locations where network members congregate"
        },
        {
          name: "Hierarchical Analysis",
          category: "behavioral_analysis",
          description: "Determine leadership structure based on behavior patterns"
        }
      ],
      requiredEvidence: ["video_analysis", "community_analysis", "note", "link"]
    },
    {
      name: "Threat Assessment & Validation",
      description: "Comprehensive threat assessment workflow. Used to validate and document specific threats requiring escalation or law enforcement involvement.",
      category: "threat_assessment",
      icon: "alert",
      isPublic: true,
      defaultPhases: [
        {
          name: "Threat Identification",
          description: "Document the specific threat and supporting evidence",
          tasks: [
            "Describe the threat in detail",
            "Compile all supporting evidence",
            "Document timeline of concerning behavior",
            "Assess immediate risk level"
          ]
        },
        {
          name: "Evidence Validation",
          description: "Verify quality and reliability of evidence",
          tasks: [
            "Review AI confidence scores",
            "Validate license plate readings",
            "Confirm vehicle identifications",
            "Cross-check with community validations"
          ]
        },
        {
          name: "Contextual Analysis",
          description: "Understand broader context and implications",
          tasks: [
            "Research vehicle registration if available",
            "Check for patterns with known threats",
            "Assess target's vulnerability",
            "Document environmental factors"
          ]
        },
        {
          name: "Documentation & Escalation",
          description: "Prepare comprehensive threat package for authorities",
          tasks: [
            "Compile evidence package",
            "Write executive summary",
            "Document chain of custody",
            "Prepare law enforcement briefing if needed"
          ]
        }
      ],
      defaultTactics: [
        {
          name: "Evidence Cross-Validation",
          category: "surveillance_detection",
          description: "Validate threat through multiple independent evidence sources"
        },
        {
          name: "Confidence Score Analysis",
          category: "pattern_analysis",
          description: "Assess AI confidence levels and validate low-confidence detections"
        },
        {
          name: "Community Intelligence Integration",
          category: "network_mapping",
          description: "Incorporate community threat validations and shared intelligence"
        },
        {
          name: "Risk Assessment Matrix",
          category: "behavioral_analysis",
          description: "Quantify threat level using structured risk assessment criteria"
        }
      ],
      requiredEvidence: ["video_analysis", "note", "document"]
    }
  ];

  const existingTemplates = await storage.getAllInvestigationTemplates();
  const existingNames = new Set(existingTemplates.map(t => t.name));

  for (const template of templates) {
    if (!existingNames.has(template.name)) {
      await storage.createInvestigationTemplate(template);
      console.log(`[InvestigationTemplates] Created template: ${template.name}`);
    }
  }

  console.log("[InvestigationTemplates] Template seeding complete");
}
