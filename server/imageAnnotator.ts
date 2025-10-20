import sharp from 'sharp';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Draw a yellow bounding box on an image to highlight detected vehicle
 * @param imageBuffer - Original image buffer
 * @param boundingBox - Bounding box coordinates in pixels
 * @param boxColor - Color of the bounding box (default: yellow)
 * @param boxWidth - Width of the bounding box line (default: 4)
 * @returns Annotated image buffer with bounding box drawn
 */
export async function drawBoundingBox(
  imageBuffer: Buffer,
  boundingBox: BoundingBox,
  options: {
    boxColor?: string;
    boxWidth?: number;
    label?: string;
  } = {}
): Promise<Buffer> {
  const { boxColor = '#FFFF00', boxWidth = 4, label } = options;

  try {
    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata();
    const imageWidth = metadata.width || 0;
    const imageHeight = metadata.height || 0;

    if (imageWidth === 0 || imageHeight === 0) {
      console.warn('Invalid image dimensions, returning original image');
      return imageBuffer;
    }

    // Ensure bounding box is within image bounds
    const x = Math.max(0, Math.min(boundingBox.x, imageWidth - 1));
    const y = Math.max(0, Math.min(boundingBox.y, imageHeight - 1));
    const width = Math.min(boundingBox.width, imageWidth - x);
    const height = Math.min(boundingBox.height, imageHeight - y);

    // Create SVG overlay with bounding box
    const svg = `
      <svg width="${imageWidth}" height="${imageHeight}">
        <rect 
          x="${x}" 
          y="${y}" 
          width="${width}" 
          height="${height}" 
          fill="none" 
          stroke="${boxColor}" 
          stroke-width="${boxWidth}"
        />
        ${label ? `
          <rect 
            x="${x}" 
            y="${Math.max(0, y - 25)}" 
            width="${Math.min(label.length * 10 + 10, width)}" 
            height="25" 
            fill="${boxColor}" 
            opacity="0.8"
          />
          <text 
            x="${x + 5}" 
            y="${Math.max(18, y - 7)}" 
            font-family="Arial, sans-serif" 
            font-size="16" 
            font-weight="bold" 
            fill="#000000"
          >${label}</text>
        ` : ''}
      </svg>
    `;

    // Composite the SVG overlay onto the original image
    const annotatedBuffer = await sharp(imageBuffer)
      .composite([
        {
          input: Buffer.from(svg),
          top: 0,
          left: 0,
        },
      ])
      .jpeg({ quality: 90 })
      .toBuffer();

    return annotatedBuffer;
  } catch (error) {
    console.error('Error drawing bounding box:', error);
    // Return original image if annotation fails
    return imageBuffer;
  }
}

/**
 * Draw multiple bounding boxes on an image
 * @param imageBuffer - Original image buffer
 * @param boxes - Array of bounding boxes with optional labels
 * @returns Annotated image buffer with all bounding boxes drawn
 */
export async function drawMultipleBoundingBoxes(
  imageBuffer: Buffer,
  boxes: Array<{
    boundingBox: BoundingBox;
    label?: string;
    color?: string;
  }>
): Promise<Buffer> {
  try {
    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata();
    const imageWidth = metadata.width || 0;
    const imageHeight = metadata.height || 0;

    if (imageWidth === 0 || imageHeight === 0 || boxes.length === 0) {
      return imageBuffer;
    }

    // Create SVG with all bounding boxes
    const rects = boxes.map(({ boundingBox, label, color = '#FFFF00' }) => {
      const x = Math.max(0, Math.min(boundingBox.x, imageWidth - 1));
      const y = Math.max(0, Math.min(boundingBox.y, imageHeight - 1));
      const width = Math.min(boundingBox.width, imageWidth - x);
      const height = Math.min(boundingBox.height, imageHeight - y);

      return `
        <rect 
          x="${x}" 
          y="${y}" 
          width="${width}" 
          height="${height}" 
          fill="none" 
          stroke="${color}" 
          stroke-width="4"
        />
        ${label ? `
          <rect 
            x="${x}" 
            y="${Math.max(0, y - 25)}" 
            width="${Math.min(label.length * 10 + 10, width)}" 
            height="25" 
            fill="${color}" 
            opacity="0.8"
          />
          <text 
            x="${x + 5}" 
            y="${Math.max(18, y - 7)}" 
            font-family="Arial, sans-serif" 
            font-size="16" 
            font-weight="bold" 
            fill="#000000"
          >${label}</text>
        ` : ''}
      `;
    }).join('');

    const svg = `
      <svg width="${imageWidth}" height="${imageHeight}">
        ${rects}
      </svg>
    `;

    // Composite the SVG overlay onto the original image
    const annotatedBuffer = await sharp(imageBuffer)
      .composite([
        {
          input: Buffer.from(svg),
          top: 0,
          left: 0,
        },
      ])
      .jpeg({ quality: 90 })
      .toBuffer();

    return annotatedBuffer;
  } catch (error) {
    console.error('Error drawing multiple bounding boxes:', error);
    return imageBuffer;
  }
}
