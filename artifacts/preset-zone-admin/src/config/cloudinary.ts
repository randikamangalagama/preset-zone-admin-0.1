// Browser-safe unsigned upload settings only. Never put a Cloudinary API secret here.
export const cloudinaryConfig = {
  cloudName: (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() ?? "",
  uploadPreset: (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() ?? "",
};

export const missingCloudinaryConfig = [
  ...(!cloudinaryConfig.cloudName ? ["VITE_CLOUDINARY_CLOUD_NAME"] : []),
  ...(!cloudinaryConfig.uploadPreset ? ["VITE_CLOUDINARY_UPLOAD_PRESET"] : []),
];

export const cloudinaryConfigured = missingCloudinaryConfig.length === 0;
