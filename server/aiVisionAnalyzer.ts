import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface VehicleDetection {
  vehicleType: string;
  vehicleModel: string | null;
  color: string;
  confidence: number;
  licensePlate: {
    plateNumber: string;
    state: string | null;
    confidence: number;
  } | null;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/**
 * Analyze a video frame using GPT-4 Vision to detect vehicles
 */
export async function analyzeFrameForVehicles(
  imageBuffer: Buffer
): Promise<VehicleDetection[]> {
  try {
    const base64Image = imageBuffer.toString('base64');
    const imageDataUrl = `data:image/jpeg;base64,${base64Image}`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are an expert vehicle detection and license plate recognition system. Analyze surveillance footage frames to identify vehicles and read license plates.

For each vehicle detected, provide:
1. Vehicle type (sedan, suv, truck, van, coupe, hatchback, motorcycle, bus)
2. Vehicle model/make if identifiable (e.g., "Toyota Camry", "Honda Accord")
3. Primary color (black, white, silver, gray, blue, red, green, yellow, brown, etc.)
4. Confidence score (0.0-1.0)
5. License plate information if visible:
   - Plate number (exact text)
   - State/region if visible
   - Confidence score for plate reading
6. Approximate bounding box position (x, y, width, height as percentages 0-100)

Return ONLY valid JSON array format with no additional text:
[
  {
    "vehicleType": "sedan",
    "vehicleModel": "Toyota Camry",
    "color": "silver",
    "confidence": 0.92,
    "licensePlate": {
      "plateNumber": "ABC1234",
      "state": "CA",
      "confidence": 0.85
    },
    "boundingBox": { "x": 30, "y": 40, "width": 25, "height": 20 }
  }
]

If no vehicles are detected, return an empty array: []
If a license plate is not visible or readable, set licensePlate to null.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this surveillance camera frame and detect all vehicles with their details and license plates.',
            },
            {
              type: 'image_url',
              image_url: {
                url: imageDataUrl,
                detail: 'high',
              },
            },
          ],
        },
      ],
      max_tokens: 2000,
      temperature: 0.3, // Lower temperature for more consistent structured output
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.warn('No content in AI response');
      return [];
    }

    // Parse the JSON response
    try {
      // Extract JSON from potential markdown code blocks
      let jsonText = content.trim();
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```json?\n?/g, '').replace(/```\n?$/g, '').trim();
      }
      
      const detections = JSON.parse(jsonText);
      
      // Validate and normalize the detections
      if (!Array.isArray(detections)) {
        console.warn('AI response is not an array:', detections);
        return [];
      }

      return detections.map((d: any) => ({
        vehicleType: (d.vehicleType || 'unknown').toLowerCase(),
        vehicleModel: d.vehicleModel || null,
        color: (d.color || 'unknown').toLowerCase(),
        confidence: Math.min(1, Math.max(0, d.confidence || 0.7)),
        licensePlate: d.licensePlate ? {
          plateNumber: (d.licensePlate.plateNumber || '').toUpperCase(),
          state: d.licensePlate.state ? d.licensePlate.state.toUpperCase() : null,
          confidence: Math.min(1, Math.max(0, d.licensePlate.confidence || 0.6)),
        } : null,
        boundingBox: {
          x: Math.max(0, Math.min(100, d.boundingBox?.x || 0)),
          y: Math.max(0, Math.min(100, d.boundingBox?.y || 0)),
          width: Math.max(0, Math.min(100, d.boundingBox?.width || 20)),
          height: Math.max(0, Math.min(100, d.boundingBox?.height || 20)),
        },
      }));
    } catch (parseError) {
      console.error('Failed to parse AI response as JSON:', content);
      console.error('Parse error:', parseError);
      return [];
    }
  } catch (error) {
    console.error('Error analyzing frame with AI:', error);
    throw error;
  }
}
