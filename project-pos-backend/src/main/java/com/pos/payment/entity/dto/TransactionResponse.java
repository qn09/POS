package com.pos.payment.entity.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class TransactionResponse {
    private Long id;
    private String transactionCode;
    private String orderCode;
    private Long senderId;
    private String senderName;
    private Long receiverId;
    private String receiverName;
    private BigDecimal amount;
    private BigDecimal fee;
    private Integer transactionType; // 1: PAYMENT, 2: WITHDRAW, 3: REFUND, 4: FEE
    private Integer status; // 1: PENDING, 2: PROCESSING, 4: SUCCESS, 5: FAILED
    private LocalDateTime timeCreated;
}
