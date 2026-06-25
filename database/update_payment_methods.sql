-- Create Payment Method Group Table
CREATE TABLE IF NOT EXISTS payment_method_group (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE
);

-- Create Payment Method Table
CREATE TABLE IF NOT EXISTS payment_method (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    group_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    FOREIGN KEY (group_id) REFERENCES payment_method_group(id) ON DELETE CASCADE
);

-- Alter Checkout Order Table to store selected methods
ALTER TABLE checkout_order ADD COLUMN method_group VARCHAR(50) DEFAULT NULL;
ALTER TABLE checkout_order ADD COLUMN payment_method VARCHAR(50) DEFAULT NULL;

-- Seed Data for Groups
INSERT INTO payment_method_group (id, name, code) VALUES 
(1, 'ATM Nội địa', 'ATM'),
(2, 'Thẻ quốc tế', 'CREDIT_CARD'),
(3, 'Mã QR', 'QR_CODE')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Seed Data for Methods
INSERT INTO payment_method (id, group_id, name, code) VALUES 
(1, 1, 'Vietcombank', 'VCB'),
(2, 1, 'Techcombank', 'TCB'),
(3, 1, 'BIDV', 'BIDV'),
(4, 2, 'Visa', 'VISA'),
(5, 2, 'Mastercard', 'MASTERCARD'),
(6, 2, 'JCB', 'JCB'),
(7, 3, 'VNPAY-QR', 'VNPAY_QR'),
(8, 3, 'Momo QR', 'MOMO_QR'),
(9, 3, 'ZaloPay QR', 'ZALOPAY_QR')
ON DUPLICATE KEY UPDATE name=VALUES(name), group_id=VALUES(group_id);
