import OpenAI from 'openai';
import { 
  OpenAITimeoutError, 
  OpenAIRateLimitError, 
  OpenAIAuthError, 
  OpenAIAPIError 
} from './errors';
import { withRetry } from './retryUtils';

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
 * Validate bounding box coordinates to ensure they are reasonable
 * Returns true if the bounding box is valid, false otherwise
 */
export function isValidBoundingBox(bbox: { x: number; y: number; width: number; height: number }): boolean {
  // Bounding box must be within 0-100 percentage range
  if (bbox.x < 0 || bbox.x > 100) return false;
  if (bbox.y < 0 || bbox.y > 100) return false;
  if (bbox.width < 0 || bbox.width > 100) return false;
  if (bbox.height < 0 || bbox.height > 100) return false;
  
  // Bounding box must not extend beyond image bounds
  if (bbox.x + bbox.width > 100) return false;
  if (bbox.y + bbox.height > 100) return false;
  
  // Bounding box must have minimum size (at least 2% of image in each dimension)
  // This filters out tiny detections that are likely errors
  if (bbox.width < 2 || bbox.height < 2) return false;
  
  // Bounding box should not be unreasonably large (>80% of entire frame)
  // A vehicle detection that covers 80%+ of the frame is likely incorrect
  if (bbox.width > 80 || bbox.height > 80) return false;
  
  // Check aspect ratio - vehicles should not have extreme aspect ratios
  const aspectRatio = bbox.width / bbox.height;
  // Allow aspect ratios between 0.3 (tall/narrow) and 4 (wide/short)
  if (aspectRatio < 0.3 || aspectRatio > 4) return false;
  
  return true;
}

/**
 * Analyze a video frame using GPT-4 Vision to detect vehicles
 */
export async function analyzeFrameForVehicles(
  imageBuffer: Buffer
): Promise<VehicleDetection[]> {
  const startTime = Date.now();
  
  try {
    const base64Image = imageBuffer.toString('base64');
    const imageDataUrl = `data:image/jpeg;base64,${base64Image}`;

    // Wrap OpenAI API call with retry logic for transient failures
    const response = await withRetry(
      async () => {
        // Create a timeout promise (30 seconds)
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new OpenAITimeoutError('GPT-4 Vision API call timed out after 30 seconds')), 30000);
        });

        // Race between API call and timeout
        const apiCallPromise = openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: `You are an expert vehicle detection and license plate recognition system for surveillance analysis. Your goal is to provide CONSISTENT and ACCURATE vehicle identification across multiple frames.

CRITICAL CONSISTENCY RULES:
1. Always use BOTH vehicleType (category) AND vehicleModel (specific make/model) consistently
2. vehicleType must be ONE of: sedan, suv, truck, van, coupe, hatchback, motorcycle, bus, pickup
3. vehicleModel should include make AND model when identifiable (e.g., "Toyota RAV4", "Honda Civic", "Ford F-150")
4. If you cannot identify the specific model, use just the make (e.g., "Toyota", "Honda") or set to null
5. Use STANDARD color names: black, white, silver, gray, blue, red, green, yellow, brown, beige, orange, purple
6. License plates are CRITICAL for tracking - read them carefully and consistently

IMPORTANT: Be consistent! The same vehicle appearing in multiple frames should have:
- IDENTICAL vehicleType (don't switch between "suv" and the model name)
- IDENTICAL vehicleModel (e.g., always "Toyota RAV4", not sometimes "Toyota" and sometimes "RAV4")
- IDENTICAL color
- IDENTICAL license plate

WHAT IS A VEHICLE (MANDATORY CHECKLIST):
Before marking something as a vehicle, it MUST have ALL of these:
✓ WHEELS visible (cars have 4 wheels, motorcycles have 2)
✓ BODY/CHASSIS made of metal/glass (not wood, leaves, or organic material)
✓ WINDOWS or WINDSHIELD (for cars/trucks/SUVs/vans)
✓ DOORS visible (for cars/trucks/SUVs/vans)
✓ LICENSE PLATE area or visible plate (front or rear)
✓ Recognizable automotive shape (not a tree trunk, pole, or building)

COMMON FALSE POSITIVES TO AVOID (NEVER DETECT THESE):
❌ TREES - even if shape is vaguely car-like, trees have leaves/branches/bark texture
❌ BUSHES/SHRUBS - vegetation is not a vehicle
❌ POLES/POSTS - vertical objects are not vehicles
❌ BUILDINGS/STRUCTURES - walls, roofs, and architecture are not vehicles
❌ SHADOWS - dark areas on pavement are not vehicles
❌ TRASH BINS/MAILBOXES - stationary objects are not vehicles
❌ REFLECTIONS - reflections in windows/water are not vehicles

BOUNDING BOX REQUIREMENTS (CRITICAL):
- Bounding boxes MUST tightly surround the ACTUAL VEHICLE BODY with wheels visible inside
- The box must contain the vehicle's wheels, body, and windows - NOT surrounding trees/objects
- x, y = top-left corner of the vehicle as percentages (0-100)
- width, height = dimensions as percentages (0-100)
- BOX MUST BE: 2-80% of image width/height (vehicles can't be tiny specs or fill entire frame)
- ASPECT RATIO must be 0.3-4.0 (vehicles aren't extremely tall/skinny or extremely wide/flat)
- VERIFICATION: Look at what's INSIDE the box - do you see wheels, metal body, windows? If NO, don't include it!
- If unsure whether something is a vehicle, SET CONFIDENCE BELOW 0.6 or SKIP IT ENTIRELY

For each vehicle detected, provide:
1. vehicleType: Category from the list above (e.g., "suv")
2. vehicleModel: Specific make and model if identifiable (e.g., "Toyota RAV4") or null
3. color: Primary color from standard list
4. confidence: Detection confidence (0.0-1.0) - be HONEST, lower confidence if positioning is uncertain
5. licensePlate: {plateNumber, state, confidence} or null if not visible
6. boundingBox: {x, y, width, height} as percentages (0-100) marking EXACTLY where the vehicle is

Return ONLY valid JSON array format with no additional text:
[
  {
    "vehicleType": "suv",
    "vehicleModel": "Toyota RAV4",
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

        return await Promise.race([apiCallPromise, timeoutPromise]);
      },
      {
        maxRetries: 2,
        initialDelayMs: 2000,
        maxDelayMs: 5000,
      },
      'OpenAI Vision API call'
    );
    
    const elapsed = Date.now() - startTime;
    console.log(`[AI] GPT-4 Vision API call completed in ${elapsed}ms`);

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

      // Filter and validate detections
      const validDetections = detections
        .filter((d: any) => {
          // FIRST: Reject detections without proper bounding box data
          // Don't allow missing or zero-value coordinates to pass through
          if (!d.boundingBox) {
            console.warn(`[AI] Rejected detection - missing boundingBox entirely`);
            return false;
          }
          
          // Check that all required bbox fields exist and are non-zero
          const hasValidCoordinates = 
            typeof d.boundingBox.x === 'number' &&
            typeof d.boundingBox.y === 'number' &&
            typeof d.boundingBox.width === 'number' && d.boundingBox.width > 0 &&
            typeof d.boundingBox.height === 'number' && d.boundingBox.height > 0;
          
          if (!hasValidCoordinates) {
            console.warn(`[AI] Rejected detection - invalid or zero bounding box coordinates:`, d.boundingBox);
            return false;
          }
          
          return true;
        })
        .map((d: any) => {
          // Now that we know bbox exists and has valid data, clamp to safe ranges
          const bbox = {
            x: Math.max(0, Math.min(100, d.boundingBox.x)),
            y: Math.max(0, Math.min(100, d.boundingBox.y)),
            width: Math.max(0, Math.min(100, d.boundingBox.width)),
            height: Math.max(0, Math.min(100, d.boundingBox.height)),
          };

          return {
            vehicleType: (d.vehicleType || 'unknown').toLowerCase(),
            vehicleModel: d.vehicleModel || null,
            color: (d.color || 'unknown').toLowerCase(),
            confidence: Math.min(1, Math.max(0, d.confidence || 0.7)),
            licensePlate: d.licensePlate ? {
              plateNumber: (d.licensePlate.plateNumber || '').toUpperCase(),
              state: d.licensePlate.state ? d.licensePlate.state.toUpperCase() : null,
              confidence: Math.min(1, Math.max(0, d.licensePlate.confidence || 0.6)),
            } : null,
            boundingBox: bbox,
            isValidBox: isValidBoundingBox(bbox), // Add validation flag
          };
        })
        .filter((d: any) => {
          // SECOND: Validate the bounding box geometry
          if (!d.isValidBox) {
            console.warn(`[AI] Rejected detection with invalid bounding box geometry:`, d.boundingBox);
            return false;
          }
          // Also require minimum confidence for the overall detection
          // Increased to 0.6 to reduce false positives (trees, poles, etc.)
          if (d.confidence < 0.6) {
            console.warn(`[AI] Rejected detection with low confidence: ${d.confidence}`);
            return false;
          }
          return true;
        })
        .map((d: any) => {
          // Remove the validation flag before returning
          const { isValidBox, ...detection } = d;
          return detection;
        });

      console.log(`[AI] Validated ${validDetections.length} out of ${detections.length} detections`);
      return validDetections;
    } catch (parseError) {
      console.error('Failed to parse AI response as JSON:', content);
      console.error('Parse error:', parseError);
      return [];
    }
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[AI] Error analyzing frame with AI (after ${elapsed}ms):`, error);
    
    // Categorize OpenAI-specific errors
    if (error instanceof OpenAITimeoutError) {
      throw error;
    }
    
    // Check for rate limiting (429 status code)
    if (error && typeof error === 'object' && 'status' in error) {
      const statusError = error as any;
      if (statusError.status === 429 || statusError.code === 'rate_limit_exceeded') {
        throw new OpenAIRateLimitError(statusError.message || 'Rate limit exceeded');
      }
      if (statusError.status === 401 || statusError.code === 'invalid_api_key') {
        throw new OpenAIAuthError(statusError.message || 'Invalid API key');
      }
    }
    
    // Check error message for common patterns
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.toLowerCase().includes('rate limit')) {
      throw new OpenAIRateLimitError(errorMessage);
    }
    if (errorMessage.toLowerCase().includes('unauthorized') || errorMessage.toLowerCase().includes('api key')) {
      throw new OpenAIAuthError(errorMessage);
    }
    if (errorMessage.toLowerCase().includes('timeout') || errorMessage.toLowerCase().includes('timed out')) {
      throw new OpenAITimeoutError(errorMessage);
    }
    
    // Generic OpenAI API error
    throw new OpenAIAPIError(errorMessage);
  }
}
