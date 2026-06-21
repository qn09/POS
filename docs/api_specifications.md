# Tài liệu Đặc tả API - Cổng thanh toán (Payment Gateway API Specifications)

Tài liệu này định nghĩa các API cốt lõi dùng cho luồng tích hợp giữa **Website bán hàng (Merchant Website)**, **Trang thanh toán dùng chung (Checkout Page)** và **Backend Cổng thanh toán (Core Payment Gateway)**.

---

## 1. API dành cho Merchant (Website bán hàng tích hợp)

### 1.1. Tạo Đơn hàng và Liên kết thanh toán (Create Payment Link)
API cho phép Website bán hàng của Merchant gửi thông tin đơn hàng để lấy liên kết thanh toán.

* **Endpoint:** `POST /api/v1/payment-links`
* **Content-Type:** `application/json`
* **Request Header:** 
  * `Authorization: Bearer <Merchant_JWT_Token>` (hoặc sử dụng `Merchant-ID` + chữ ký `Checksum` ở body để định danh).
* **Request Body:**
```json
{
  "amount": 250000.00,
  "orderCode": "ORDER_100239_ABC",
  "description": "Thanh toan hoa don mua quan ao",
  "returnUrl": "https://merchant-store.com/checkout/success",
  "cancelUrl": "https://merchant-store.com/checkout/cancel",
  "checksum": "8f8e9185a53...2f7823bc" // SHA-256 (amount + orderCode + secretKey)
}
```
* **Response Body (Thành công):**
```json
{
  "errorCode": 0,
  "message": "Thành công",
  "data": {
    "orderCode": "ORDER_100239_ABC",
    "linkUrl": "http://localhost:3000/request/checkout/ORDER_100239_ABC",
    "timeExpired": "2026-06-19T11:39:00Z"
  }
}
```

---

## 2. API dành cho Trang Checkout (Trang nhập thông tin thẻ)

### 2.1. Lấy thông tin chi tiết đơn hàng (Get Order Details)
Gọi khi khách hàng truy cập vào trang Checkout để hiển thị thông tin tiền, tên cửa hàng nhận tiền.

* **Endpoint:** `GET /api/v1/checkout-orders/{orderCode}`
* **Response Body:**
```json
{
  "errorCode": 0,
  "message": "Thành công",
  "data": {
    "orderCode": "ORDER_100239_ABC",
    "amount": 250000.00,
    "description": "Thanh toan hoa don mua quan ao",
    "merchantName": "Cửa Hàng Thời Trang ABC",
    "status": 1, // 1: Chờ thanh toán, 2: Đang xử lý, 4: Thành công, 5: Hủy
    "timeLimit": "2026-06-19T11:39:00Z"
  }
}
```

---

### 2.2. Kiểm tra xác thực thẻ tín dụng (Check 3DS Enrollment)
Gửi thông tin thẻ tín dụng của khách hàng để kiểm tra thẻ có tham gia chương trình bảo mật 3D Secure hay không.

* **Endpoint:** `POST /api/v1/payments/credit/enrollment`
* **Request Body:**
```json
{
  "orderCode": "ORDER_100239_ABC",
  "cardNumber": "4111111111111111",
  "cardHolderName": "NGUYEN VAN A",
  "expirationMonth": "12",
  "expirationYear": "2030",
  "cvv": "123"
}
```
* **Response Body (Trường hợp yêu cầu nhập OTP - Challenge Flow):**
```json
{
  "errorCode": 0,
  "message": "Yêu cầu xác thực bảo mật 3D Secure",
  "data": {
    "decision": "CHALLENGE",
    "responseCode": "100",
    "transactionId": "TXN_781839851381",
    "acsURL": "https://bank-otp-simulator.com/3ds-verify", // Trang nhập OTP của Ngân hàng
    "paReq": "eyJhbGciOiJIUzI1NiIsIn..." // Token gửi kèm trang OTP
  }
}
```
* **Response Body (Trường hợp được duyệt thẳng - Frictionless Flow):**
```json
{
  "errorCode": 0,
  "message": "Giao dịch đã được duyệt trực tiếp",
  "data": {
    "decision": "ACCEPT",
    "responseCode": "100",
    "transactionId": "TXN_781839851381",
    "acsURL": null, // Không cần nhập OTP
    "paReq": null
  }
}
```

---

### 2.3. Đối soát kết quả xác thực 3DS (Validate 3DS Validation)
Gọi sau khi khách hàng đã xác thực OTP thành công tại trang của Ngân hàng để Cổng thanh toán chốt kết quả giao dịch và trừ tiền.

* **Endpoint:** `POST /api/v1/payments/credit/validate`
* **Request Body:**
```json
{
  "orderCode": "ORDER_100239_ABC",
  "transactionId": "TXN_781839851381"
}
```
* **Response Body:**
```json
{
  "errorCode": 0,
  "message": "Thanh toán thành công",
  "data": {
    "orderCode": "ORDER_100239_ABC",
    "status": 4, // 4: SUCCESS
    "amount": 250000.00,
    "authorizationCode": "AUTH_807132",
    "timePaid": "2026-06-19T10:40:15Z"
  }
}
```

---

## 3. Webhook (IPN - Instant Payment Notification)

### 3.1. Thông báo kết quả giao dịch về Website bán hàng
Cổng thanh toán tự động gọi ngầm API của Merchant Store để đồng bộ trạng thái đơn hàng khi giao dịch thành công.

* **Method:** `POST` (Đường dẫn do Merchant đăng ký lúc tạo đơn hàng, ví dụ: `returnUrl` hoặc `notifyUrl`)
* **Request Body:**
```json
{
  "orderCode": "ORDER_100239_ABC",
  "amount": 250000.00,
  "status": "SUCCESS",
  "transactionCode": "TXN_781839851381",
  "secureHash": "a1b2c3d4e5f6g7h8..." // Checksum do Cổng thanh toán ký để Merchant verify dữ liệu
}
```
* **Phản hồi yêu cầu từ Merchant:** Trả về HTTP Status `200 OK` để xác nhận đã tiếp nhận Webhook.
