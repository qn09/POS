# Kế hoạch Xây dựng Đồ án: Hệ thống Cổng thanh toán & Merchant Portal

Bản kế hoạch này hướng dẫn bạn từng bước xây dựng một dự án Đồ án tốt nghiệp hoặc Đồ án môn học về **Cổng thanh toán điện tử (Payment Gateway)** mô phỏng kiến trúc thực tế của các hệ thống như VNPay, MoMo, OnePay.

---

## 1. Tổng quan Đề tài

### Mục tiêu đề tài:
Xây dựng hệ thống Cổng thanh toán trung gian, cho phép các cửa hàng (Merchant) tích hợp thanh toán thẻ nội địa (ATM) và thẻ quốc tế (Visa/Mastercard) thông qua liên kết thanh toán (Payment Link) và mã QR, đi kèm hệ thống quản trị dòng tiền cho Merchant và Admin.

### Kiến trúc công nghệ đề xuất:
* **Frontend (Merchant Portal & Checkout Page):** ReactJS (hoặc Next.js) kết hợp với Material-UI (MUI) hoặc TailwindCSS.
* **Backend (Core Payment Gateway):** Java Spring Boot (Spring Web, Spring Security, Spring Data JPA).
* **Database:** MySQL (lưu trữ thông tin giao dịch, cấu hình phí) & Redis (quản lý session và lưu trữ mã OTP tạm thời).
* **Security:** Sử dụng mã Hash (SHA-256) kết hợp Secret Key để kiểm thử tính toàn vẹn dữ liệu (Checksum) giữa Merchant và Cổng thanh toán.

---

## 2. Luồng Nghiệp vụ Thanh toán (Sequence Diagram)

Sơ đồ dưới đây mô tả chi tiết luồng xử lý giao dịch từ lúc khách hàng mua hàng cho tới khi ngân hàng xác nhận thành công:

```mermaid
sequenceDiagram
    actor Customer as Khách hàng
    participant MerchantWeb as Website bán hàng
    participant GatewayWeb as Cổng Thanh Toán (React)
    participant GatewayCore as Backend Gateway (Spring Boot)
    participant BankMock as Giả lập Ngân hàng (Napas/Cyber)

    Customer->>MerchantWeb: Chọn mua hàng & Thanh toán
    MerchantWeb->>GatewayCore: Gọi API Tạo đơn hàng (Amount, OrderCode, Checksum)
    GatewayCore-->>MerchantWeb: Trả về link thanh toán (URL Checkout)
    MerchantWeb->>GatewayWeb: Redirect Khách hàng sang trang Checkout
    Customer->>GatewayWeb: Nhập thông tin thẻ (ATM/Visa) & Xác nhận
    GatewayWeb->>GatewayCore: Gọi API Check Enrollment / Authenticate
    GatewayCore->>BankMock: Request xác thực 3DS / OTP
    BankMock-->>GatewayCore: Trả về AcsUrl (yêu cầu OTP) hoặc Success (Frictionless)
    GatewayCore-->>GatewayWeb: Trả về kết quả xác thực
    
    alt Yêu cầu xác thực OTP (Challenge Flow)
        GatewayWeb->>Customer: Hiển thị popup nhập OTP/xác thực
        Customer->>GatewayWeb: Nhập OTP & Xác nhận
        GatewayWeb->>GatewayCore: Gửi OTP xác thực
        GatewayCore->>BankMock: Validate OTP & Thực hiện trừ tiền
        BankMock-->>GatewayCore: Trả về kết quả (Thành công / Thất bại)
    end
    
    GatewayCore->>GatewayCore: Cập nhật DB (Status = SUCCESS) & Cộng số dư ví Merchant
    GatewayCore->>MerchantWeb: Gửi Webhook/IPN thông báo kết quả ngầm
    GatewayCore-->>GatewayWeb: Trả về kết quả Thành công cho giao diện
    GatewayWeb->>Customer: Hiển thị màn hình thành công màu xanh lá
```

---

## 3. Thiết kế Cơ sở Dữ liệu (Database Schema)

Dưới đây là các bảng cốt lõi cần thiết kế cho dự án:

```mermaid
erDiagram
    MERCHANT ||--o{ PAYMENT_LIMIT_CONFIG : "has"
    MERCHANT ||--o{ ACCOUNT : "owns"
    MERCHANT ||--o{ CHECKOUT_ORDER : "receives"
    ACCOUNT ||--o{ TRANSACTION : "records"
    CHECKOUT_ORDER ||--|| TRANSACTION : "generates"
    CHECKOUT_ORDER ||--|| PAYMENT_LINK : "binds"

    MERCHANT {
        bigint id PK
        string name "Tên doanh nghiệp"
        string business_registration_number "Mã số thuế/ĐKKD"
        string email
        string secret_key "Khóa dùng để tạo chữ ký checksum"
        int status "1: Mới tạo, 2: Đã kích hoạt, 3: Bị khóa"
    }

    ACCOUNT {
        bigint id PK
        bigint merchant_id FK
        decimal balance "Số dư khả dụng"
        decimal balance_freezing "Số dư bị đóng băng/đối soát"
        decimal balance_pending "Số dư chờ chuyển"
        string currency "VND, USD"
    }

    CHECKOUT_ORDER {
        bigint id PK
        string order_code UK "Mã đơn hàng duy nhất"
        bigint merchant_id FK
        decimal amount
        string description
        int status "1: Chờ thanh toán, 2: Đang xử lý, 4: Thành công, 5: Hủy"
        timestamp time_limit "Thời gian hết hạn thanh toán"
    }

    TRANSACTION {
        bigint id PK
        string transaction_code UK
        bigint checkout_order_id FK
        bigint sender_id "ID ví chuyển (thường là Admin)"
        bigint receiver_id "ID ví nhận (Merchant)"
        decimal amount "Số tiền thực tế"
        decimal fee "Phí giao dịch"
        int transaction_type "1: Thanh toán, 2: Rút tiền, 3: Hoàn tiền, 4: Phí"
        int status "1: Chờ duyệt, 2: Đang xử lý, 4: Thành công, 5: Thất bại"
    }

    PAYMENT_LINK {
        bigint id PK
        string order_code FK
        string link_url "Đường dẫn thanh toán"
        timestamp time_expired
        int status "1: Chưa dùng, 3: Đã dùng, 4: Đã hủy"
    }
```

---

## 4. Kế hoạch Thực hiện trong 6 Tuần (Roadmap)

> [!TIP]
> Bạn nên phát triển Backend trước để làm nền tảng kiểm thử API qua Postman, sau đó mới xây dựng giao diện ReactJS để kết nối.

### Tuần 1: Khởi động & Thiết kế Database
* Thiết kế mô hình ERD Database chi tiết.
* Khởi tạo dự án Spring Boot và cấu hình kết nối database (MySQL).
* Tạo các Entity, Repositories lớp JPA.
* Viết tài liệu mô tả đặc tả API (API Specifications) cho các luồng.

### Tuần 2: Viết Backend Core - Quản lý Tài khoản & Merchant
* Xây dựng module đăng ký, đăng nhập tài khoản Merchant (Spring Security + JWT).
* Viết API quản lý số dư ví Merchant, xem danh sách giao dịch gần đây.
* Viết API duyệt và kích hoạt tài khoản Merchant (dành cho Admin).

### Tuần 3: Viết Backend Core - Luồng Tạo Đơn hàng & Mock API
* Xây dựng luồng tạo đơn hàng, tạo liên kết thanh toán (`Payment Link`).
* Tạo thuật toán sinh chữ ký bảo mật (Checksum SHA-256) từ các tham số giao dịch kết hợp với `Secret Key` của Merchant để chống giả mạo đơn hàng.
* Tạo các API giả lập Mock Bank (mô phỏng NAPAS ATM và Cybersource Visa) để phản hồi kết quả giao dịch.

### Tuần 4: Phát triển Frontend - Trang Checkout (Trang Thanh toán dùng chung)
* Xây dựng giao diện nhập thông tin thẻ ATM (số thẻ, tên chủ thẻ, ngày phát hành) và thẻ Visa/Mastercard (số thẻ, CVV).
* Tích hợp luồng kiểm tra trạng thái đơn hàng thời gian thực.
* Thiết kế giao diện kết quả giao dịch: Màn hình xanh lá khi thành công (`CheckCircle`), màn hình đỏ khi thất bại (`HighlightOff`).

### Tuần 5: Phát triển Frontend - Merchant Portal
* Xây dựng giao diện Dashboard cho Merchant: Biểu đồ doanh thu ngày/tháng, số dư ví khả dụng.
* Chức năng tạo nhanh Payment Link / Mã QR tĩnh để gửi cho khách hàng.
* Chức năng đối soát, yêu cầu rút tiền về tài khoản ngân hàng thật của Merchant.

### Tuần 6: Tích hợp, Bảo mật & Báo cáo Đồ án
* Kiểm thử tích hợp toàn diện từ Website bán hàng giả lập -> Cổng thanh toán -> Mock Bank -> Cập nhật số dư Merchant.
* Xử lý lỗi bảo mật: Validate đầu vào, chặn lỗi trùng lặp giao dịch (Idempotency Key), xử lý tranh chấp đồng thời (Concurrency).
* Viết báo cáo đồ án (Mô tả bài toán, Kiến trúc hệ thống, Sơ đồ Sequence, Kết quả đạt được).

---

## 5. Điểm cộng Công nghệ (Cho điểm tối đa)

> [!IMPORTANT]
> Đây là các bài toán thực tế giúp đồ án của bạn vượt trội hơn các đồ án E-commerce thông thường:
1. **Luồng Webhook/IPN:** Viết cơ chế cổng thanh toán tự động gọi ngược lại một API ngầm của Website bán hàng để cập nhật trạng thái đơn hàng, phòng trường hợp khách hàng thanh toán xong nhưng tắt trình duyệt trước khi redirect về.
2. **Xử lý Race Condition:** Đảm bảo khi có hàng trăm giao dịch nạp/rút cùng lúc, số dư tài khoản ví Merchant được cập nhật chính xác (Sử dụng cơ chế `Pessimistic Locking` hoặc `Optimistic Locking` trong JPA).
3. **Idempotency (Chống thanh toán lặp):** Gửi kèm một `Idempotency-Key` trong mỗi yêu cầu thanh toán. Nếu click nút thanh toán 2 lần liên tiếp, hệ thống chỉ xử lý giao dịch 1 lần duy nhất.
