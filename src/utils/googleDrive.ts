import type { DriveFileEntry } from '../types/portal';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Your Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export interface DriveFolderInfo {
  id: string;
  name: string;
  webViewLink?: string;
}

async function driveFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  if (!res.ok) {
    let details = `Google Drive request failed (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        details = errJson.error.message;
      }
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(details);
  }
  return res;
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function findOrCreateDriveFolder(
  accessToken: string,
  folderName: string,
  parentFolderId?: string
): Promise<DriveFolderInfo> {
  const cleanName = folderName.trim() || 'ClassTurn MCQ Bank — All India';
  const parentClause = parentFolderId
    ? ` and '${escapeDriveQueryValue(parentFolderId)}' in parents`
    : '';
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${escapeDriveQueryValue(
    cleanName
  )}'${parentClause} and trashed = false`;

  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name,webViewLink)&spaces=drive`;

  const searchRes = await driveFetch(searchUrl, accessToken);
  const searchData = (await searchRes.json()) as { files?: DriveFolderInfo[] };

  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0];
  }

  const createPayload: Record<string, unknown> = {
    name: cleanName,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentFolderId) {
    createPayload.parents = [parentFolderId];
  }

  const createRes = await driveFetch(
    `${DRIVE_API_BASE}/files?fields=id,name,webViewLink`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(createPayload),
    }
  );

  return (await createRes.json()) as DriveFolderInfo;
}

export async function listDriveFolderFiles(
  accessToken: string,
  folderId: string
): Promise<DriveFileEntry[]> {
  const q = `'${escapeDriveQueryValue(folderId)}' in parents and trashed = false`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name,mimeType,modifiedTime,size,webViewLink)&orderBy=modifiedTime desc&pageSize=100`;

  const res = await driveFetch(url, accessToken);
  const data = (await res.json()) as { files?: DriveFileEntry[] };
  return data.files ?? [];
}

export async function upsertDriveFile(
  accessToken: string,
  params: {
    folderId: string;
    fileName: string;
    mimeType: string;
    content: string;
    existingFileId?: string;
  }
): Promise<DriveFileEntry> {
  const { folderId, fileName, mimeType, content, existingFileId } = params;
  const boundary = `classturn_batch_${Date.now()}`;

  const metadata = existingFileId
    ? { name: fileName, mimeType }
    : { name: fileName, mimeType, parents: [folderId] };

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    `Content-Type: ${mimeType}; charset=UTF-8`,
    '',
    content,
    `--${boundary}--`,
  ].join('\r\n');

  const url = existingFileId
    ? `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(
        existingFileId
      )}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink`
    : `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink`;

  const res = await driveFetch(url, accessToken, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  return (await res.json()) as DriveFileEntry;
}

export async function downloadDriveFileText(
  accessToken: string,
  fileId: string
): Promise<string> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`;
  const res = await driveFetch(url, accessToken);
  return await res.text();
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`;
  await driveFetch(url, accessToken, { method: 'DELETE' });
}
