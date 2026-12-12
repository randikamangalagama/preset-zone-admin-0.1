import { cloudinaryConfig, cloudinaryConfigured } from '@/config/cloudinary';

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  originalFilename: string;
  bytes: number;
}

export function uploadToCloudinary(
  file: File,
  resourceType: 'image' | 'raw' | 'auto',
  onProgress?: (loaded: number, total: number) => void,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    if (!cloudinaryConfigured) {
      reject(
        new Error(
          'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.',
        ),
      );
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudinaryConfig.cloudName,
    )}/${resourceType}/upload`;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', cloudinaryConfig.uploadPreset);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(event.loaded, event.total);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          onProgress?.(file.size, file.size);
          resolve({
            url: data.secure_url as string,
            publicId: (data.public_id as string) ?? '',
            originalFilename: (data.original_filename as string) ?? file.name,
            bytes: typeof data.bytes === 'number' ? data.bytes : file.size,
          });
          return;
        }
        const message =
          data?.error?.message ||
          `Cloudinary upload failed for "${file.name}" (HTTP ${xhr.status}).`;
        reject(new Error(message));
      } catch {
        reject(
          new Error(
            `Unexpected response from Cloudinary while uploading "${file.name}" (HTTP ${xhr.status}).`,
          ),
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          `Network error while uploading "${file.name}" to Cloudinary. Check your connection and cloud name.`,
        ),
      );
    };

    xhr.onabort = () => {
      reject(new Error(`Upload cancelled for "${file.name}".`));
    };

    xhr.send(formData);
  });
}
