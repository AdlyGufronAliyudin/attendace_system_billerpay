import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

export type UploadedFileData = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

export type DetectedFile = { ext: 'jpg' | 'png' | 'pdf'; mime: string };

export function detectFileType(buffer: Buffer): DetectedFile | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('latin1') === '%PDF-') {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  return null;
}

function uploadRoot() {
  return resolve(process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads'));
}

export async function saveLeaveAttachment(buffer: Buffer, ext: string) {
  const relativePath = join('leave', `${randomUUID()}.${ext}`);
  const absolutePath = join(uploadRoot(), relativePath);
  await mkdir(join(uploadRoot(), 'leave'), { recursive: true });
  await writeFile(absolutePath, buffer, { flag: 'wx' });
  return relativePath;
}

export function resolveAttachmentPath(relativePath: string) {
  const root = uploadRoot();
  const absolutePath = resolve(root, relativePath);
  if (!absolutePath.startsWith(root + sep)) {
    throw new Error('Invalid attachment path');
  }
  return absolutePath;
}

export async function removeLeaveAttachment(relativePath: string) {
  try {
    await unlink(resolveAttachmentPath(relativePath));
  } catch {
  }
}
