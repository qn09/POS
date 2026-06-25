-- 1. Bảng Merchant (Cửa hàng)
CREATE TABLE IF NOT EXISTS merchant (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    business_registration_number VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    secret_key VARCHAR(255) NOT NULL,
    status INT NOT NULL DEFAULT 1 COMMENT '1: NEW, 2: ACTIVE, 3: LOCKED',
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Bảng Users (Tài khoản người dùng đăng nhập của Merchant)
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    merchant_id BIGINT NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) NOT NULL DEFAULT 'ROLE_MERCHANT' COMMENT 'ROLE_MERCHANT, ROLE_ADMIN',
    status INT NOT NULL DEFAULT 1 COMMENT '1: ACTIVE, 2: LOCKED',
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchant(id) ON DELETE CASCADE
);

-- 3. Bảng Account (Tài khoản ví của Merchant)
CREATE TABLE IF NOT EXISTS account (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    merchant_id BIGINT NOT NULL,
    balance DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
    balance_freezing DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
    balance_pending DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(10) NOT NULL DEFAULT 'VND',
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchant(id) ON DELETE CASCADE
);

-- 4. Bảng Checkout Order (Đơn đặt hàng thanh toán)
CREATE TABLE IF NOT EXISTS checkout_order (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(100) NOT NULL UNIQUE,
    merchant_id BIGINT NOT NULL,
    amount DECIMAL(18, 2) NOT NULL,
    description TEXT,
    status INT NOT NULL DEFAULT 1 COMMENT '1: NEW (Unpaid), 2: PROCESSING, 4: SUCCESS (Paid), 5: CANCELLED',
    time_limit TIMESTAMP NOT NULL,
    method_group VARCHAR(50) DEFAULT NULL,
    payment_method VARCHAR(50) DEFAULT NULL,
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchant(id) ON DELETE CASCADE
);

-- 5. Bảng Transaction (Lịch sử giao dịch ví)
CREATE TABLE IF NOT EXISTS transaction (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    transaction_code VARCHAR(100) NOT NULL UNIQUE,
    checkout_order_id BIGINT,
    sender_id BIGINT NOT NULL COMMENT 'ID Merchant chuyển tiền',
    receiver_id BIGINT NOT NULL COMMENT 'ID Merchant nhận tiền',
    amount DECIMAL(18, 2) NOT NULL,
    fee DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
    transaction_type INT NOT NULL COMMENT '1: PAYMENT, 2: WITHDRAW, 3: REFUND, 4: FEE',
    status INT NOT NULL DEFAULT 1 COMMENT '1: PENDING, 2: PROCESSING, 4: SUCCESS, 5: FAILED',
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (checkout_order_id) REFERENCES checkout_order(id) ON DELETE SET NULL,
    FOREIGN KEY (sender_id) REFERENCES merchant(id),
    FOREIGN KEY (receiver_id) REFERENCES merchant(id)
);

-- 6. Bảng Payment Link (Liên kết thanh toán)
CREATE TABLE IF NOT EXISTS payment_link (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(100) NOT NULL UNIQUE,
    link_url VARCHAR(500) NOT NULL,
    status INT NOT NULL DEFAULT 1 COMMENT '1: NEW, 3: USED, 4: CANCELLED',
    time_expired TIMESTAMP NOT NULL,
    time_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_code) REFERENCES checkout_order(order_code) ON DELETE CASCADE
);

-- 7. Bảng Nhóm phương thức thanh toán
CREATE TABLE IF NOT EXISTS payment_method_group (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE
);

-- 8. Bảng Chi tiết phương thức thanh toán
CREATE TABLE IF NOT EXISTS payment_method (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    group_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    FOREIGN KEY (group_id) REFERENCES payment_method_group(id) ON DELETE CASCADE
);
