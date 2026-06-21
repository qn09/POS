package com.pos.payment.entity.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "account")
@Data
public class Account {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false)
    private BigDecimal balance = BigDecimal.ZERO;

    @Column(name = "balance_freezing", nullable = false)
    private BigDecimal balanceFreezing = BigDecimal.ZERO;

    @Column(name = "balance_pending", nullable = false)
    private BigDecimal balancePending = BigDecimal.ZERO;

    @Column(nullable = false)
    private String currency = "VND";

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
