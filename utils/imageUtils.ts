
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export const resizeImage = (base64Str: string, maxWidth = 1024, maxHeight = 1024): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64Str;
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // Calculate new dimensions
      if (width > maxWidth || height > maxHeight) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      } else {
        // If image is smaller than max dimensions, return original
        resolve(base64Str);
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }
      
      // Draw and export as PNG to ensure compatibility and quality
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = (err) => reject(err);
  });
};

export const cropImageShape = (
  imageSrc: string,
  shape: 'circle' | 'square' | 'heart' | 'star' | 'triangle' | 'hexagon' | 'octagon' | 'cloud' | 'message_bubble' | 'diamond'
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = Math.min(img.width, img.height);
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject("No canvas context");

      // Draw Shape Mask
      ctx.beginPath();
      const cx = size / 2;
      const cy = size / 2;
      const r = size / 2;

      if (shape === 'circle') {
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      } else if (shape === 'square') {
        ctx.rect(0, 0, size, size);
      } else if (shape === 'heart') {
        const topCurveHeight = size * 0.3;
        ctx.moveTo(cx, cy + size * 0.2);
        // top left curve
        ctx.bezierCurveTo(
          cx, cy - topCurveHeight,
          cx - size / 2, cy - topCurveHeight,
          cx - size / 2, cy + topCurveHeight / 3 // upper section
        );
        // bottom left curve
        ctx.bezierCurveTo(
          cx - size / 2, cy + (size + topCurveHeight) / 2,
          cx, cy + (size + topCurveHeight) / 2,
          cx, size
        );
        // bottom right curve
        ctx.bezierCurveTo(
            cx, cy + (size + topCurveHeight) / 2,
            cx + size / 2, cy + (size + topCurveHeight) / 2,
            cx + size / 2, cy + topCurveHeight / 3
        );
         // top right curve
         ctx.bezierCurveTo(
            cx + size / 2, cy - topCurveHeight,
            cx, cy - topCurveHeight,
            cx, cy + size * 0.2
          );
      } else if (shape === 'star') {
        const spikes = 5;
        const outerRadius = r;
        const innerRadius = r / 2;
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
          x = cx + Math.cos(rot) * outerRadius;
          y = cy + Math.sin(rot) * outerRadius;
          ctx.lineTo(x, y);
          rot += step;

          x = cx + Math.cos(rot) * innerRadius;
          y = cy + Math.sin(rot) * innerRadius;
          ctx.lineTo(x, y);
          rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
      } else if (shape === 'triangle') {
        // Equilateral triangle
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * Math.sin(Math.PI / 3), cy + r * Math.cos(Math.PI / 3));
        ctx.lineTo(cx - r * Math.sin(Math.PI / 3), cy + r * Math.cos(Math.PI / 3));
        ctx.closePath();
      } else if (shape === 'hexagon') {
        for (let i = 0; i < 6; i++) {
            const angle = 2 * Math.PI / 6 * i;
            const a = angle - Math.PI / 6; 
            const x = cx + r * Math.cos(a);
            const y = cy + r * Math.sin(a);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
      } else if (shape === 'octagon') {
        for (let i = 0; i < 8; i++) {
            const angle = 2 * Math.PI / 8 * i - Math.PI / 8;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
      } else if (shape === 'diamond') {
        ctx.moveTo(cx, 0);
        ctx.lineTo(size, cy);
        ctx.lineTo(cx, size);
        ctx.lineTo(0, cy);
        ctx.closePath();
      } else if (shape === 'cloud') {
         // Simple cloud using overlapping circles
         // Draw circles as separate subpaths, clip will use union
         ctx.moveTo(cx + r * 0.5, cy);
         ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); 
         ctx.moveTo(cx - r * 0.5 + r * 0.4, cy + r * 0.1);
         ctx.arc(cx - r * 0.5, cy + r * 0.1, r * 0.4, 0, Math.PI * 2);
         ctx.moveTo(cx + r * 0.5 + r * 0.4, cy + r * 0.1);
         ctx.arc(cx + r * 0.5, cy + r * 0.1, r * 0.4, 0, Math.PI * 2);
         ctx.moveTo(cx + r * 0.4, cy - r * 0.4);
         ctx.arc(cx, cy - r * 0.4, r * 0.4, 0, Math.PI * 2);
      } else if (shape === 'message_bubble') {
         const pad = size * 0.1;
         const w = size - pad * 2;
         const h = size * 0.8 - pad * 2;
         const br = size * 0.1; // border radius
         const x = pad;
         const y = pad;
         
         ctx.moveTo(x + br, y);
         ctx.lineTo(x + w - br, y);
         ctx.quadraticCurveTo(x + w, y, x + w, y + br);
         ctx.lineTo(x + w, y + h - br);
         ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
         // Tail
         ctx.lineTo(x + w * 0.7, y + h);
         ctx.lineTo(x + w * 0.6, y + h + size * 0.15);
         ctx.lineTo(x + w * 0.5, y + h);
         
         ctx.lineTo(x + br, y + h);
         ctx.quadraticCurveTo(x, y + h, x, y + h - br);
         ctx.lineTo(x, y + br);
         ctx.quadraticCurveTo(x, y, x + br, y);
      }
      
      ctx.closePath();
      ctx.clip();

      // Draw Image Centered (object-fit: cover equivalent)
      const sx = (img.width - size) / 2;
      const sy = (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, 0, 0, size, size);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
  });
};

export const cropImageCustomMask = (
  imageSrc: string,
  maskSrc: string
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = () => {
      const mask = new Image();
      mask.crossOrigin = "anonymous";
      mask.src = maskSrc;
      mask.onload = () => {
        const size = Math.min(img.width, img.height);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject("No canvas context");

        // 1. Draw Mask
        // We stretch the mask to fill the square crop area. 
        // This allows users to use any aspect ratio mask and have it apply to the square crop.
        ctx.drawImage(mask, 0, 0, size, size);

        // 2. Composite Mode
        ctx.globalCompositeOperation = 'source-in';

        // 3. Draw Image (Centered Crop)
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;
        ctx.drawImage(img, sx, sy, size, size, 0, 0, size, size);

        resolve(canvas.toDataURL('image/png'));
      };
      mask.onerror = () => reject("Failed to load mask image");
    };
    img.onerror = () => reject("Failed to load source image");
  });
};

export const cropToAspectRatio = (
  imageSrc: string,
  targetRatio: number
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject("No canvas context");

      const imgRatio = img.width / img.height;
      
      let renderWidth = img.width;
      let renderHeight = img.height;
      let sx = 0;
      let sy = 0;

      // Logic to determine crop area (Center Crop)
      if (imgRatio > targetRatio) {
        // Image is wider than target
        renderWidth = img.height * targetRatio;
        sx = (img.width - renderWidth) / 2;
      } else {
        // Image is taller than target
        renderHeight = img.width / targetRatio;
        sy = (img.height - renderHeight) / 2;
      }

      // Set canvas to the cropped dimensions (maintaining resolution)
      canvas.width = renderWidth;
      canvas.height = renderHeight;

      ctx.drawImage(
        img, 
        sx, sy, renderWidth, renderHeight, // Source crop
        0, 0, renderWidth, renderHeight   // Destination (full canvas)
      );

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
  });
};