/*
  Warnings:

  - The primary key for the `Cursor` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `Cursor` table. All the data in the column will be lost.
  - Added the required column `module` to the `Cursor` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Cursor" (
    "module" TEXT NOT NULL PRIMARY KEY,
    "txDigest" TEXT NOT NULL,
    "eventSeq" TEXT NOT NULL
);
INSERT INTO "new_Cursor" ("eventSeq", "txDigest") SELECT "eventSeq", "txDigest" FROM "Cursor";
DROP TABLE "Cursor";
ALTER TABLE "new_Cursor" RENAME TO "Cursor";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
