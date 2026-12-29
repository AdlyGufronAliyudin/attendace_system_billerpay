-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "domisiliSamaKtp" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "domisiliAlamat" VARCHAR(255),
ADD COLUMN     "domisiliProvinsi" VARCHAR(100),
ADD COLUMN     "domisiliKabupaten" VARCHAR(100),
ADD COLUMN     "domisiliKecamatan" VARCHAR(100),
ADD COLUMN     "domisiliDesa" VARCHAR(100),
ADD COLUMN     "domisiliWilayahKode" VARCHAR(10),
ADD COLUMN     "domisiliRt" VARCHAR(3),
ADD COLUMN     "domisiliRw" VARCHAR(3);
