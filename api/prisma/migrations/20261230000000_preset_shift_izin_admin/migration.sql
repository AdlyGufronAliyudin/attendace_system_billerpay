-- CreateTable
CREATE TABLE "ShiftPreset" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "startTime" VARCHAR(5) NOT NULL,
    "endTime" VARCHAR(5) NOT NULL,
    "color" VARCHAR(7) NOT NULL,
    "lateToleranceMinutes" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShiftPreset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShiftPreset_name_key" ON "ShiftPreset"("name");

-- Preset bawaan (sebelumnya tertanam di frontend)
INSERT INTO "ShiftPreset" ("name", "startTime", "endTime", "color", "updatedAt") VALUES
    ('Shift Pagi', '07:00', '15:00', '#F59E0B', CURRENT_TIMESTAMP),
    ('Shift Siang', '12:00', '20:00', '#0EA5E9', CURRENT_TIMESTAMP),
    ('Shift Sore', '15:00', '23:00', '#8B5CF6', CURRENT_TIMESTAMP),
    ('Shift Malam', '22:00', '06:00', '#334155', CURRENT_TIMESTAMP);

-- AlterTable: izin yang dicatat admin tidak wajib punya lampiran
ALTER TABLE "LeaveRequest" ADD COLUMN "createdById" INTEGER,
ALTER COLUMN "attachmentPath" DROP NOT NULL,
ALTER COLUMN "attachmentName" DROP NOT NULL,
ALTER COLUMN "attachmentMime" DROP NOT NULL,
ALTER COLUMN "attachmentSize" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
