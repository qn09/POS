package com.pos.payment.entity.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transaction")
@Data
public class Transaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "transaction_code", nullable = false, unique = true)
    private String transactionCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "checkout_order_id")
    private CheckoutOrder checkoutOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private Merchant sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receiver_id", nullable = false)
    private Merchant receiver;

    @Column(nullable = false)
    private BigDecimal amount;

    @Column(nullable = false)
    private BigDecimal fee = BigDecimal.ZERO;

    @Column(name = "transaction_type", nullable = false)
    private Integer transactionType; // 1: PAYMENT, 2: WITHDRAW, 3: REFUND, 4: FEE

    @Column(nullable = false)
    private Integer status = 1; // 1: PENDING, 2: PROCESSING, 4: SUCCESS, 5: FAILED

    @Column(name = "time_created", updatable = false)
    private LocalDateTime timeCreated = LocalDateTime.now();

    @Column(name = "time_updated")
    private LocalDateTime timeUpdated = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        timeCreated = LocalDateTime.now();
        timeUpdated = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        timeUpdated = LocalDateTime.now();
    }
}
