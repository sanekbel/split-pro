import { UploadResponseSchema } from '~/types/notifications';

import '~/env';

const compressImage = async (file: File, maxSizeMB: number) => {
  if (!file.type.startsWith('image/')) {
    return file;
  }

  // Large, and only needed once a picture has been chosen.
  const { default: imageCompression } = await import('browser-image-compression');

  return imageCompression(file, {
    maxSizeMB,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg',
  });
};

export const validateUploadSize = (file: File, maxSizeMB: number) => {
  const maxSize = maxSizeMB * 1024 * 1024;
  return file.size <= maxSize;
};

export const prepareImageForUpload = async (file: File, maxSizeMB: number) =>
  compressImage(file, maxSizeMB);

export const uploadImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/v1/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(response.statusText);
  }

  const data: unknown = await response.json();
  const validated = UploadResponseSchema.safeParse(data);
  if (!validated.success) {
    throw new Error('Invalid upload response');
  }

  return validated.data.key;
};
