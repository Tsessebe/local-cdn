// src/types/index.ts

export type FileCategory = 'IMAGE' | 'FAVICON' | 'DOCUMENT' | 'FONT' | 'OTHER';

export interface CDNFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  category: FileCategory;
  tags: string[];
  downloads: number;
  createdAt: string;
  updatedAt: string;
  url: string;
}

export interface UploadResponse {
  success: boolean;
  file?: CDNFile;
  error?: string;
}

export interface FilesResponse {
  files: CDNFile[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DeleteResponse {
  success: boolean;
  error?: string;
}

export interface Settings {
  maxUploadSizeMb: number;
  allowedTypes: string[];
  cdnBaseUrl: string;
}

export interface StatsResponse {
  totalFiles: number;
  totalSize: number;
  totalDownloads: number;
  byCategory: Record<FileCategory, number>;
  recentFiles: CDNFile[];
}
