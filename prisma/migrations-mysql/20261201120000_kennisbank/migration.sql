-- CreateTable
CREATE TABLE `Kennisdocument` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `titel` VARCHAR(191) NOT NULL,
    `groep` VARCHAR(191) NOT NULL,
    `volgorde` INTEGER NOT NULL DEFAULT 0,
    `bron` VARCHAR(191) NOT NULL DEFAULT '',
    `stand` VARCHAR(191) NOT NULL DEFAULT '',
    `inhoud` LONGTEXT NOT NULL,
    `versie` INTEGER NOT NULL DEFAULT 1,
    `aangemaaktOp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `bijgewerktOp` DATETIME(3) NOT NULL,
    `bijgewerktDoor` VARCHAR(191) NOT NULL DEFAULT '',

    UNIQUE INDEX `Kennisdocument_slug_key`(`slug`),
    INDEX `Kennisdocument_groep_volgorde_idx`(`groep`, `volgorde`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Kennisitem` (
    `id` VARCHAR(191) NOT NULL,
    `soort` VARCHAR(191) NOT NULL,
    `titel` VARCHAR(191) NOT NULL,
    `volgorde` INTEGER NOT NULL DEFAULT 0,
    `velden` LONGTEXT NOT NULL,
    `documentSlug` VARCHAR(191) NULL,
    `kop` VARCHAR(191) NOT NULL DEFAULT '',
    `bron` VARCHAR(191) NOT NULL DEFAULT '',
    `stand` VARCHAR(191) NOT NULL DEFAULT '',
    `versie` INTEGER NOT NULL DEFAULT 1,
    `aangemaaktOp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `bijgewerktOp` DATETIME(3) NOT NULL,
    `bijgewerktDoor` VARCHAR(191) NOT NULL DEFAULT '',

    INDEX `Kennisitem_soort_volgorde_idx`(`soort`, `volgorde`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Kennisversie` (
    `id` VARCHAR(191) NOT NULL,
    `doel` VARCHAR(191) NOT NULL,
    `doelId` VARCHAR(191) NOT NULL,
    `titel` VARCHAR(191) NOT NULL,
    `gegevens` LONGTEXT NOT NULL,
    `reden` VARCHAR(191) NOT NULL,
    `vervangenOp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `vervangenDoor` VARCHAR(191) NOT NULL,

    INDEX `Kennisversie_doel_doelId_idx`(`doel`, `doelId`),
    INDEX `Kennisversie_vervangenOp_idx`(`vervangenOp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
