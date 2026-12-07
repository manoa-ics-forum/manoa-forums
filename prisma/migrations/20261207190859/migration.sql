/*
  Warnings:

  - You are about to drop the column `createTime` on the `Comment` table. All the data in the column will be lost.
  - You are about to drop the column `createTime` on the `Post` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Comment" DROP COLUMN "createTime";

-- AlterTable
ALTER TABLE "Post" DROP COLUMN "createTime",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
