import { NextRequest, NextResponse } from 'next/server';
import { getSessionOf } from '@/lib/auth';
import { MANAGERS } from '@/lib/roles';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary if keys are provided
const isCloudinaryConfigured = 
  process.env.CLOUDINARY_CLOUD_NAME && 
  process.env.CLOUDINARY_API_KEY && 
  process.env.CLOUDINARY_API_SECRET;

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    if (!(await getSessionOf(MANAGERS))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Image must be smaller than 5 MB' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const ext = detectImageExtension(buffer);
    if (!ext) {
      return NextResponse.json(
        { error: 'Only JPEG, PNG, and WebP images are allowed' },
        { status: 400 }
      );
    }

    if (isCloudinaryConfigured) {
      // Stream buffer directly to Cloudinary
      const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          { folder: 'ragaartspace_uploads', resource_type: 'image', format: ext },
          (error, result) => {
            if (error || !result?.secure_url) {
              reject(error ?? new Error('Upload failed'));
            } else {
              resolve({ secure_url: result.secure_url });
            }
          }
        ).end(buffer);
      });

      return NextResponse.json({ imageUrl: uploadResult.secure_url });
    } else {
      // Fallback: local disk storage for development only
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'File upload not supported in production without Cloudinary configuration' },
          { status: 500 }
        );
      }
      const uploadDir = join(process.cwd(), 'public', 'uploads');
      await mkdir(uploadDir, { recursive: true });

      const uniqueFileName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;
      const filePath = join(uploadDir, uniqueFileName);

      await writeFile(filePath, buffer);

      return NextResponse.json({ imageUrl: `/uploads/${uniqueFileName}` });
    }
  } catch (error: any) {
    console.error('Error uploading file:', error);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }
}
