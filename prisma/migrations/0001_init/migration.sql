-- CreateTable
CREATE TABLE "File" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "filename" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "path" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'OTHER',
    "tags" TEXT NOT NULL DEFAULT '',
    "downloads" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "maxUploadSizeMb" INTEGER NOT NULL DEFAULT 50,
    "allowedTypes" TEXT NOT NULL DEFAULT 'image/*,text/*,application/json,application/xml,application/pdf',
    "cdnBaseUrl" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "File_mimeType_idx" ON "File"("mimeType");

-- CreateIndex
CREATE INDEX "File_category_idx" ON "File"("category");

-- CreateIndex
CREATE INDEX "File_createdAt_idx" ON "File"("createdAt");

-- Seed default settings
INSERT INTO "Settings" ("id", "maxUploadSizeMb", "allowedTypes", "cdnBaseUrl", "createdAt", "updatedAt")
VALUES (1, 50, 'image/*,text/*,application/json,application/xml,application/pdf', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
