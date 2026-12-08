import crypto from "node:crypto";
import type {
  CreateFolderInput,
  DocumentStorageProvider,
  LinkOptions,
  StoredDocument,
  StoredFolder,
  UploadInput,
} from "./types";

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3";

export interface GoogleDriveConfig {
  accessToken: string;
  sharedDriveId?: string;
  rootFolderId?: string;
}

/**
 * Google Drive API v3 Adapter (Blueprint Section 7 & 8.1)
 * - Uses supportsAllDrives=true for Google Workspace Shared Drives
 * - Stores Drive file IDs & folder IDs; never persists raw binaries in PostgreSQL
 */
export class GoogleDriveStorageProvider implements DocumentStorageProvider {
  public readonly providerName = "GOOGLE_DRIVE" as const;

  constructor(private readonly config: GoogleDriveConfig) {}

  private authHeaders(extra: Record<string, string> = {}): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.accessToken}`,
      ...extra,
    };
  }

  async createFolder(input: CreateFolderInput): Promise<StoredFolder> {
    const parentId = input.parentFolderId ?? this.config.rootFolderId;
    const body = {
      name: input.name,
      mimeType: "application/vnd.google-apps.folder",
      ...(parentId ? { parents: [parentId] } : {}),
    };

    const res = await fetch(
      `${DRIVE_API_BASE}/files?supportsAllDrives=true&fields=id,name,webViewLink`,
      {
        method: "POST",
        headers: this.authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      }
    );

    if (!res.ok) {
      throw new Error(`Google Drive createFolder failed (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as { id: string; name: string; webViewLink?: string };
    return {
      providerFolderId: data.id,
      name: data.name,
      webViewUrl: data.webViewLink,
    };
  }

  async createResumableUploadSession(input: {
    fileName: string;
    mimeType: string;
    folderId?: string;
  }): Promise<{ uploadUrl: string; folderId?: string }> {
    const parentId = input.folderId ?? this.config.rootFolderId;
    const metadata = {
      name: input.fileName,
      mimeType: input.mimeType,
      ...(parentId ? { parents: [parentId] } : {}),
    };

    const res = await fetch(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&supportsAllDrives=true`,
      {
        method: "POST",
        headers: this.authHeaders({
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Type": input.mimeType,
        }),
        body: JSON.stringify(metadata),
      }
    );

    if (!res.ok) {
      throw new Error(`Google Drive resumable session failed (${res.status}): ${await res.text()}`);
    }

    const uploadUrl = res.headers.get("location");
    if (!uploadUrl) {
      throw new Error("Google Drive did not return resumable upload Location header");
    }

    return { uploadUrl, folderId: parentId };
  }

  async upload(input: UploadInput): Promise<StoredDocument> {
    const parentId = input.folderId ?? this.config.rootFolderId;
    const boundary = `pp_boundary_${crypto.randomBytes(8).toString("hex")}`;
    const metadataPart = JSON.stringify({
      name: input.fileName,
      mimeType: input.mimeType,
      ...(parentId ? { parents: [parentId] } : {}),
    });

    const preamble = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n--${boundary}\r\nContent-Type: ${input.mimeType}\r\n\r\n`,
      "utf8"
    );
    const closing = Buffer.from(`\r\n--${boundary}--`, "utf8");
    const multipartBody = Buffer.concat([preamble, input.buffer, closing]);

    const res = await fetch(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,mimeType,size,md5Checksum,webViewLink,parents`,
      {
        method: "POST",
        headers: this.authHeaders({
          "Content-Type": `multipart/related; boundary=${boundary}`,
        }),
        body: multipartBody,
      }
    );

    if (!res.ok) {
      throw new Error(`Google Drive upload failed (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      md5Checksum?: string;
      webViewLink?: string;
      parents?: string[];
    };

    const localChecksum = crypto.createHash("sha256").update(input.buffer).digest("hex");
    return {
      providerFileId: data.id,
      providerFolderId: data.parents?.[0] ?? parentId,
      name: data.name,
      mimeType: data.mimeType,
      sizeBytes: Number(data.size ?? input.buffer.length),
      checksum: data.md5Checksum ?? localChecksum,
      webViewUrl: data.webViewLink,
    };
  }

  async getMetadata(providerFileId: string): Promise<StoredDocument> {
    const res = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(
        providerFileId
      )}?supportsAllDrives=true&fields=id,name,mimeType,size,md5Checksum,webViewLink,parents`,
      { headers: this.authHeaders() }
    );
    if (!res.ok) {
      throw new Error(`Google Drive getMetadata failed (${res.status})`);
    }
    const data = (await res.json()) as {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      md5Checksum?: string;
      webViewLink?: string;
      parents?: string[];
    };
    return {
      providerFileId: data.id,
      providerFolderId: data.parents?.[0],
      name: data.name,
      mimeType: data.mimeType,
      sizeBytes: Number(data.size ?? 0),
      checksum: data.md5Checksum ?? "",
      webViewUrl: data.webViewLink,
    };
  }

  async createAccessLink(providerFileId: string, _options?: LinkOptions): Promise<string> {
    const meta = await this.getMetadata(providerFileId);
    return meta.webViewUrl ?? `https://drive.google.com/file/d/${providerFileId}/view`;
  }

  async download(providerFileId: string): Promise<Buffer> {
    const res = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(
        providerFileId
      )}?alt=media&supportsAllDrives=true`,
      { headers: this.authHeaders() }
    );
    if (!res.ok) {
      throw new Error(`Google Drive download failed (${res.status})`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  async delete(providerFileId: string): Promise<void> {
    const res = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(
        providerFileId
      )}?supportsAllDrives=true`,
      { method: "DELETE", headers: this.authHeaders() }
    );
    if (!res.ok && res.status !== 404) {
      throw new Error(`Google Drive delete failed (${res.status})`);
    }
  }
}

export function buildGoogleOAuthUrl(state: string): string {
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const redirectUri = process.env.GOOGLE_REDIRECT_URI ?? "";
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}
