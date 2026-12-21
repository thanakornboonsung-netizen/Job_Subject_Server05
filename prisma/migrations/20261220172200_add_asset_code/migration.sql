ALTER TABLE `equipments` ADD COLUMN `assetCode` VARCHAR(20) NULL;

UPDATE `equipments`
SET `assetCode` = CONCAT('EQ-', LPAD(`id`, 5, '0'))
WHERE `assetCode` IS NULL;

ALTER TABLE `equipments`
  MODIFY `assetCode` VARCHAR(20) NOT NULL;

CREATE UNIQUE INDEX `equipments_assetCode_key`
  ON `equipments`(`assetCode`);