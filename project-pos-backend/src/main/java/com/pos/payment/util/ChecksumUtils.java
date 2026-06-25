package com.pos.payment.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

public class ChecksumUtils {

    /**
     * Sinh mã SHA-256 Checksum từ các tham số giao dịch.
     * Thuật toán: SHA-256(amount + orderCode + secretKey)
     */
    public static String generateChecksum(BigDecimal amount, String orderCode, String secretKey) {
        // Định dạng số tiền để tránh sai lệch dấu phẩy động (ví dụ: 250000.00 -> 250000.00)
        String amountStr = amount.setScale(2, RoundingMode.HALF_UP).toPlainString();
        String rawData = amountStr + orderCode + secretKey;
        return sha256(rawData);
    }

    /**
     * Xác thực chữ ký Checksum gửi từ Merchant.
     */
    public static boolean verifyChecksum(BigDecimal amount, String orderCode, String secretKey, String clientChecksum) {
        String serverChecksum = generateChecksum(amount, orderCode, secretKey);
        return serverChecksum.equalsIgnoreCase(clientChecksum);
    }

    private static String sha256(String base) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(base.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not found", e);
        }
    }
}
