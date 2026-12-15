import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { resolveAttachmentPath } from '../leave-requests/leave-storage.js';

export async function saveUserDocument(buffer: Buffer, ext: string) {
  const relativePath = join('users', `${randomUUID()}.${ext}`);
  const absolutePath = resolveAttachmentPath(relativePath);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, buffer, { flag: 'wx' });
  return relativePath;
}

export async function saveUserPhoto(buffer: Buffer, ext: string) {
  const relativePath = join('photos', `${randomUUID()}.${ext}`);
  const absolutePath = resolveAttachmentPath(relativePath);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, buffer, { flag: 'wx' });
  return relativePath;
}
