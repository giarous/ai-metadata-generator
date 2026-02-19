
/**
 * Converts a File object to a Base64 string.
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Strip the prefix so we consistently pass raw base64 strings everywhere
      resolve(result.split(',')[1]); 
    };
    reader.onerror = (error) => reject(error);
  });
};

/**
 * Gets the width and height of an image file.
 */
export const getImageDimensions = (file: File): Promise<{width: number, height: number}> => {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
};

/**
 * Resizes an image client-side to ensure large files don't exceed API limits or crash the browser.
 */
export const resizeImage = (base64: string, maxWidth: number = 2048): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    // If prefix is missing (raw base64), prepend a generic data URI prefix to allow loading.
    // Browsers generally handle type sniffing well even if we default to image/jpeg.
    img.src = base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;

    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width <= maxWidth) {
        // If image is already small enough, just return the original base64
        // Logic: if it has a comma (data URI), split and take the second part. 
        // If not (raw base64), split returns [base64] -> index 1 is undefined -> return base64.
        resolve(base64.split(',')[1] || base64);
        return;
      }

      const canvas = document.createElement('canvas');

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      
      // Using moderate quality to drastically reduce string size while keeping AI accuracy
      resolve(canvas.toDataURL('image/jpeg', 0.85).split(',')[1]);
    };
  });
};