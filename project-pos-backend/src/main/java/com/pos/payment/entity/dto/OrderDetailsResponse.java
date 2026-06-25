package com.pos.payment.entity.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OrderDetailsResponse {
    private String orderCode;
    private BigDecimal amount;
    private String description;
    private String merchantName;
    private Integer status;
    private LocalDateTime timeLimit;
    private String methodGroup;
    private String paymentMethod;
}
