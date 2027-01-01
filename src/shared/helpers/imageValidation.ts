export const MIN_PHOTO_SIZE = 5 * 1024;
export const MAX_PHOTO_SIZE = 20 * 1024 * 1024;
export const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const HEIC_PHOTO_EXTENSIONS = /\.(heif|heic)$/i;
const HEIF_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

type PhotoFormat = 'jpeg' | 'png' | 'webp' | 'heif';

export const getPhotoFormatFromExtension = (
  fileName: string
): PhotoFormat | null => {
  const extension = fileName.split('.').pop()?.toLowerCase();

  if (extension === 'jpg' || extension === 'jpeg') return 'jpeg';
  if (extension === 'png') return 'png';
  if (extension === 'webp') return 'webp';
  if (extension === 'heif' || extension === 'heic') return 'heif';

  return null;
};

export const getPhotoFormatFromContent = async (
  file: File
): Promise<PhotoFormat | null> => {
  const bytes = new Uint8Array(await file.slice(0, 64 * 1024).arrayBuffer());

  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'jpeg';
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }

  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return 'webp';
  }

  if (
    bytes.length >= 16 &&
    String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp'
  ) {
    const boxSize = new DataView(bytes.buffer).getUint32(0);
    const boxEnd = Math.min(boxSize || bytes.length, bytes.length);

    for (let offset = 8; offset + 4 <= boxEnd; offset += 4) {
      const brand = String.fromCharCode(...bytes.slice(offset, offset + 4));
      if (HEIF_BRANDS.has(brand)) return 'heif';
    }
  }

  return null;
};

export const isHeicPhoto = (file: File): boolean =>
  file.type.toLowerCase() === 'image/heic' ||
  file.type.toLowerCase() === 'image/heif' ||
  HEIC_PHOTO_EXTENSIONS.test(file.name);

export const convertHeicToJpeg = async (file: File): Promise<File> => {
  const { default: convert } = await import('heic-convert/browser');
  const converted = await convert({
    buffer: new Uint8Array(await file.arrayBuffer()),
    format: 'JPEG',
    quality: 0.8,
  });
  const jpegBuffer = new ArrayBuffer(converted.byteLength);
  new Uint8Array(jpegBuffer).set(converted);

   const fileName = file.name.replace(/\.(heic|heif)$/i, '') + '.jpg';

 return new File([jpegBuffer], fileName, {
    type: 'image/jpeg',
    lastModified: file.lastModified,
  });
};

export const getImageDimensions = async (
  blob: Blob
): Promise<{ width: number; height: number }> => {
  const imageUrl = URL.createObjectURL(blob);

  try {
    const image = new Image();
    const dimensions = await new Promise<{ width: number; height: number }>(
      (resolve, reject) => {
        image.onload = () =>
          resolve({
            width: image.naturalWidth,
            height: image.naturalHeight,
          });
        image.onerror = () => reject(new Error('Failed to decode image.'));
        image.src = imageUrl;
      }
    );

    return dimensions;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
};
export const prepareAvatarImage = async (
  file: File
): Promise<File> => {
  const isHeic = isHeicPhoto(file);

  const sourceFile = isHeic
    ? await convertHeicToJpeg(file)
    : file;

  if (
    !isHeic &&
    getPhotoFormatFromExtension(file.name) !== 'jpeg'
  ) {
    return file;
  }

  const imageUrl = URL.createObjectURL(sourceFile);
  const canvas = document.createElement('canvas');

  try {
    const image = new Image();

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error('Failed to decode avatar image.'));
      image.src = imageUrl;
    });

    const { naturalWidth, naturalHeight } = image;

    if (naturalWidth < 400 || naturalHeight < 400) {
      return sourceFile;
    }

    const maxDimension = 2048;

    const scale = Math.min(
      1,
      maxDimension / Math.max(naturalWidth, naturalHeight)
    );

    const safeScale = Math.max(
      scale,
      400 / Math.min(naturalWidth, naturalHeight)
    );

    canvas.width = Math.round(naturalWidth * safeScale);
    canvas.height = Math.round(naturalHeight * safeScale);

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Canvas is not supported.');
    }

    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    for (const quality of [0.9, 0.8, 0.7, 0.6, 0.5, 0.4]) {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) {
              resolve(result);
            } else {
              reject(new Error('Failed to encode avatar.'));
            }
          },
          'image/jpeg',
          quality
        );
      });

      if (blob.size <= MAX_AVATAR_SIZE) {
        return new File(
          [blob],
          file.name.replace(/\.[^.]+$/, '') + '.jpg',
          {
            type: 'image/jpeg',
            lastModified: file.lastModified,
          }
        );
      }
    }

    throw new Error('Failed to compress avatar image.');
  } finally {
    URL.revokeObjectURL(imageUrl);
    canvas.width = 0;
    canvas.height = 0;
  }
};
