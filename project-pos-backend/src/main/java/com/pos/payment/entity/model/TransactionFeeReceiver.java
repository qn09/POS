package com.pos.payment.entity.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transaction_fee_receiver")
@Data
public class TransactionFeeReceiver {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "checkout_order_id", nullable = false)
    private CheckoutOrder checkoutOrder;

    @Column(nullable = false)
    private BigDecimal amount;

    @Column(nullable = false)
    private String status; // 'PROCESS', 'SUCCESS', 'FAILED'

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
