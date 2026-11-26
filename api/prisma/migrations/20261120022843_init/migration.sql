/*
  Warnings:

  - A unique constraint covering the columns `[templateId,groupId,date]` on the table `ScheduleTemplateDate` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[templateId,groupId,weekday]` on the table `ScheduleTemplateDay` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "TemplateMode" AS ENUM ('REGULAR', 'GROUP_ROTATION');

-- DropIndex
DROP INDEX "ScheduleTemplateDate_templateId_date_key";

-- DropIndex
DROP INDEX "ScheduleTemplateDay_templateId_weekday_key";

-- AlterTable
ALTER TABLE "ScheduleTemplate" ADD COLUMN     "mode" "TemplateMode" NOT NULL DEFAULT 'REGULAR';

-- AlterTable
ALTER TABLE "ScheduleTemplateDate" ADD COLUMN     "groupId" INTEGER;

-- AlterTable
ALTER TABLE "ScheduleTemplateDay" ADD COLUMN     "groupId" INTEGER;

-- CreateTable
CREATE TABLE "ScheduleTemplateGroup" (
    "id" SERIAL NOT NULL,
    "templateId" INTEGER NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ScheduleTemplateGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleTemplateGroupMember" (
    "id" SERIAL NOT NULL,
    "templateId" INTEGER NOT NULL,
    "groupId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "ScheduleTemplateGroupMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScheduleTemplateGroup_templateId_sortOrder_idx" ON "ScheduleTemplateGroup"("templateId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleTemplateGroup_templateId_name_key" ON "ScheduleTemplateGroup"("templateId", "name");

-- CreateIndex
CREATE INDEX "ScheduleTemplateGroupMember_groupId_idx" ON "ScheduleTemplateGroupMember"("groupId");

-- CreateIndex
CREATE INDEX "ScheduleTemplateGroupMember_userId_idx" ON "ScheduleTemplateGroupMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleTemplateGroupMember_templateId_userId_key" ON "ScheduleTemplateGroupMember"("templateId", "userId");

-- CreateIndex
CREATE INDEX "ScheduleTemplateDate_groupId_idx" ON "ScheduleTemplateDate"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleTemplateDate_templateId_groupId_date_key" ON "ScheduleTemplateDate"("templateId", "groupId", "date");

-- CreateIndex
CREATE INDEX "ScheduleTemplateDay_groupId_idx" ON "ScheduleTemplateDay"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleTemplateDay_templateId_groupId_weekday_key" ON "ScheduleTemplateDay"("templateId", "groupId", "weekday");

-- AddForeignKey
ALTER TABLE "ScheduleTemplateDay" ADD CONSTRAINT "ScheduleTemplateDay_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ScheduleTemplateGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleTemplateDate" ADD CONSTRAINT "ScheduleTemplateDate_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ScheduleTemplateGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleTemplateGroup" ADD CONSTRAINT "ScheduleTemplateGroup_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ScheduleTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleTemplateGroupMember" ADD CONSTRAINT "ScheduleTemplateGroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ScheduleTemplateGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleTemplateGroupMember" ADD CONSTRAINT "ScheduleTemplateGroupMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
