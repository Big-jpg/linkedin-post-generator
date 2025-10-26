// Vercel Blob storage adapter
import { put } from '@vercel/blob';

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const key = relKey.replace(/^\/+/, "");
  
  // Convert Uint8Array to Buffer if needed
  const uploadData = data instanceof Uint8Array ? Buffer.from(data) : data;
  
  const blob = await put(key, uploadData, {
    access: 'public',
    contentType,
  });

  return {
    key,
    url: blob.url,
  };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  // For Vercel Blob, the URL is the same as the key since files are publicly accessible
  const key = relKey.replace(/^\/+/, "");
  
  // Vercel Blob URLs are in format: https://[hash].public.blob.vercel-storage.com/[key]
  // Since we don't have a direct "get URL" method, we'll construct it from the blob token
  // In practice, you'd store the URL when uploading
  
  return {
    key,
    url: `https://blob.vercel-storage.com/${key}`, // This is a placeholder - actual URL comes from upload
  };
}

