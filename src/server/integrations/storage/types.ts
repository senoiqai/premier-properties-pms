export interface CreateFolderInput {
  name: string;
  parentFolderId?: string;
}

export interface StoredFolder {
  providerFolderId: string;
  name: string;
  webViewUrl?: string;
}

export interface UploadInput {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  folderId?: string;
}

export interface StoredDocument {
  providerFileId: string;
  providerFolderId?: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
  webViewUrl?: string;
}

export interface LinkOptions {
  expiresInSeconds?: number;
}

export interface DocumentStorageProvider {
  readonly providerName: "GOOGLE_DRIVE" | "GCS" | "DO_SPACES" | "LOCAL_DEV";
  createFolder(input: CreateFolderInput): Promise<StoredFolder>;
  upload(input: UploadInput): Promise<StoredDocument>;
  getMetadata(providerFileId: string): Promise<StoredDocument>;
  createAccessLink(providerFileId: string, options?: LinkOptions): Promise<string>;
  download(providerFileId: string): Promise<Buffer>;
  delete(providerFileId: string): Promise<void>;
}
