-- AlterTable
ALTER TABLE "exams" ADD COLUMN     "max_score" DECIMAL(6,2),
ADD COLUMN     "passing_score" DECIMAL(6,2) NOT NULL DEFAULT 0;
