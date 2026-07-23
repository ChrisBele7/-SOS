import { supabase } from '@/lib/supabase';

const JOB_PHOTOS_BUCKET = 'job-photos';
const AVATARS_BUCKET = 'avatars';

// React Native file descriptor as returned by expo-image-picker (a local uri).
export interface LocalFile {
  uri: string;
  name: string;
  mimeType?: string;
}

async function toBlob(uri: string): Promise<Blob> {
  const res = await fetch(uri);
  return res.blob();
}

/** Build a job-photos storage path (relative to the bucket) for a job. */
export function jobPhotoPath(jobId: string, file: LocalFile): string {
  return `${jobId}/${Date.now()}-${file.name}`;
}

/** Upload a file to an explicit job-photos path (job row must already exist). */
export async function uploadToJobPhotos(
  path: string,
  file: LocalFile
): Promise<string> {
  const blob = await toBlob(file.uri);
  const { error } = await supabase.storage
    .from(JOB_PHOTOS_BUCKET)
    .upload(path, blob, {
      contentType: file.mimeType ?? 'image/jpeg',
      upsert: false,
    });
  if (error) throw error;
  return path;
}

/**
 * Upload a job photo to the PRIVATE bucket at job-photos/{jobId}/{filename}.
 * Returns the storage PATH (not a URL) — store this in jobs.photo_url /
 * jobs.completion_photo_url and render it later via getSignedJobPhotoUrl().
 */
export async function uploadJobPhoto(
  jobId: string,
  file: LocalFile
): Promise<string> {
  const path = jobPhotoPath(jobId, file);
  return uploadToJobPhotos(path, file);
}

/** On-demand signed URL for a private job photo (Architecture Decision #5). */
export async function getSignedJobPhotoUrl(
  path: string,
  expiresInSeconds = 3600
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(JOB_PHOTOS_BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

/**
 * Upload an avatar to the PUBLIC bucket at avatars/{userId}/{filename}.
 * Returns a public URL (avatars are non-sensitive).
 */
export async function uploadAvatar(
  userId: string,
  file: LocalFile
): Promise<string> {
  const path = `${userId}/${Date.now()}-${file.name}`;
  const blob = await toBlob(file.uri);
  const { error } = await supabase.storage
    .from(AVATARS_BUCKET)
    .upload(path, blob, {
      contentType: file.mimeType ?? 'image/jpeg',
      upsert: true,
    });
  if (error) throw error;
  const { data } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
