-- CreateEnum
CREATE TYPE "TemplatePattern" AS ENUM ('WEEKLY', 'MONTHLY', 'YEARLY');

-- AlterTable
ALTER TABLE "ScheduleTemplate" ADD COLUMN     "pattern" "TemplatePattern" NOT NULL DEFAULT 'WEEKLY';

-- CreateTable
CREATE TABLE "ScheduleTemplateDate" (
    "id" SERIAL NOT NULL,
    "templateId" INTEGER NOT NULL,
    "date" DATE NOT NULL,

    CONSTRAINT "ScheduleTemplateDate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleTemplateDateShift" (
    "id" SERIAL NOT NULL,
    "dateId" INTEGER NOT NULL,
    "shiftId" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ScheduleTemplateDateShift_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScheduleTemplateDate_templateId_idx" ON "ScheduleTemplateDate"("templateId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleTemplateDate_templateId_date_key" ON "ScheduleTemplateDate"("templateId", "date");

-- CreateIndex
CREATE INDEX "ScheduleTemplateDateShift_shiftId_idx" ON "ScheduleTemplateDateShift"("shiftId");

-- CreateIndex
CREATE INDEX "ScheduleTemplateDateShift_dateId_sortOrder_idx" ON "ScheduleTemplateDateShift"("dateId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleTemplateDateShift_dateId_shiftId_key" ON "ScheduleTemplateDateShift"("dateId", "shiftId");

-- AddForeignKey
ALTER TABLE "ScheduleTemplateDate" ADD CONSTRAINT "ScheduleTemplateDate_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ScheduleTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleTemplateDateShift" ADD CONSTRAINT "ScheduleTemplateDateShift_dateId_fkey" FOREIGN KEY ("dateId") REFERENCES "ScheduleTemplateDate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleTemplateDateShift" ADD CONSTRAINT "ScheduleTemplateDateShift_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
