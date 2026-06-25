-- Disable foreign key checks
SET FOREIGN_KEY_CHECKS = 0;

-- Truncate order and transaction tables to start clean
TRUNCATE TABLE transaction;
TRUNCATE TABLE payment_link;
TRUNCATE TABLE checkout_order;

-- Restructure Merchant IDs to match PDF
DELETE FROM merchant WHERE id IN (1, 2, 3);

INSERT INTO merchant (id, name, business_registration_number, email, secret_key, status) VALUES
(1, 'ADMIN Gateway Pool', 'ADMIN_POOL', 'adminpool@payment.com', 'adminpoolsecretkey1234567890', 2),
(2, 'FEE Collector', 'FEE_SYSTEM', 'feecollector@payment.com', 'feecollectorsecretkey1234567890', 2),
(3, 'Cổng Thanh Toán Admin', 'ADMIN_SYSTEM', 'admin@payment.com', '7c4a8d09ca3762af61e59520943dc2b8', 2),
(4, 'Test Store', '123456789', 'teststore@payment.com', 'teststoresecretkey1234567890', 2),
(5, 'Quan Nguyen', '0379067677', 'quannguyen@payment.com', 'quannguyensecretkey1234567890', 2);

-- Update users merchant associations
UPDATE users SET merchant_id = 4 WHERE username = 'testmerchant';
UPDATE users SET merchant_id = 5 WHERE username = 'quannguyen';
UPDATE users SET merchant_id = 3 WHERE username = 'admin';

-- Recreate Accounts (wallets) with matching merchant IDs
DELETE FROM account WHERE merchant_id IN (1, 2, 3);
INSERT INTO account (merchant_id, balance, balance_freezing, balance_pending, currency) VALUES
(1, 1000000000.00, 0.00, 0.00, 'VND'),
(2, 0.00, 0.00, 0.00, 'VND'),
(3, 1000000000000.00, 0.00, 0.00, 'VND'),
(4, 50000000.00, 0.00, 0.00, 'VND'),
(5, 50000000.00, 0.00, 0.00, 'VND');

-- Create fee transaction tables mentioned in the PDF diagram
CREATE TABLE IF NOT EXISTS transaction_fee_sender (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    checkout_order_id BIGINT NOT NULL,
    amount DECIMAL(18, 2) NOT NULL,
    status VARCHAR(50) NOT NULL COMMENT 'PROCESS, SUCCESS, FAILED',
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (checkout_order_id) REFERENCES checkout_order(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transaction_fee_receiver (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    checkout_order_id BIGINT NOT NULL,
    amount DECIMAL(18, 2) NOT NULL,
    status VARCHAR(50) NOT NULL COMMENT 'PROCESS, SUCCESS, FAILED',
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (checkout_order_id) REFERENCES checkout_order(id) ON DELETE CASCADE
);

-- Enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;
