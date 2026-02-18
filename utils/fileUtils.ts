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
 * Resizes an image client-side to ensure large files don't exceed API limits or crash the browser.
 */
export const resizeImage = (base64: string, maxWidth: number = 2048): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    // If prefix is missing (raw base64), prepend a generic data URI prefix to allow loading.
    // Browsers generally handle type sniffing well even if we default to image/jpeg.
    img.src = base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;

    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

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