package com.pos.payment.entity.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutOrderResponse {
    private String orderCode;
    private BigDecimal amount;
    private String description;
    private Integer status;
    private LocalDateTime timeLimit;
    private LocalDateTime timeCreated;
    private String methodGroup;
    private String paymentMethod;
}
