-- AlterTable
ALTER TABLE "Resume" ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "publishedContent" JSONB,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 0;
