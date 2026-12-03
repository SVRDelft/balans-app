-- Koople: elk kennisitem een eigen adres, en de kluis.
-- Veilig op een bestaande database: alleen een kolom erbij (eerst gevuld met
-- het id, dat altijd uniek is) en twee nieuwe tabellen. Er gaat niets weg.

-- AlterTable
ALTER TABLE `Kennisitem` ADD COLUMN `slug` VARCHAR(191) NOT NULL DEFAULT '';
UPDATE `Kennisitem` SET `slug` = `id` WHERE `slug` = '';
ALTER TABLE `Kennisitem` ALTER COLUMN `slug` DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX `Kennisitem_soort_slug_key` ON `Kennisitem`(`soort`, `slug`);

-- CreateTable
CREATE TABLE `Kluisitem` (
    `id` VARCHAR(191) NOT NULL,
    `titel` VARCHAR(191) NOT NULL,
    `url` VARCHAR(191) NOT NULL DEFAULT '',
    `gebruikersnaam` TEXT NOT NULL,
    `wachtwoord` TEXT NOT NULL,
    `notitie` TEXT NOT NULL,
    `accountId` VARCHAR(191) NULL,
    `gewisseldOp` DATETIME(3) NULL,
    `gewisseldDoor` VARCHAR(191) NOT NULL DEFAULT '',
    `versie` INTEGER NOT NULL DEFAULT 1,
    `aangemaaktOp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `bijgewerktOp` DATETIME(3) NOT NULL,
    `bijgewerktDoor` VARCHAR(191) NOT NULL DEFAULT '',

    INDEX `Kluisitem_accountId_idx`(`accountId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Kluisversie` (
    `id` VARCHAR(191) NOT NULL,
    `kluisitemId` VARCHAR(191) NOT NULL,
    `titel` VARCHAR(191) NOT NULL,
    `gegevens` TEXT NOT NULL,
    `reden` VARCHAR(191) NOT NULL,
    `vervangenOp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `vervangenDoor` VARCHAR(191) NOT NULL,

    INDEX `Kluisversie_kluisitemId_idx`(`kluisitemId`),
    INDEX `Kluisversie_vervangenOp_idx`(`vervangenOp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
