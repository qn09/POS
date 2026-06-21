package com.pos.payment.entity.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_link")
@Data
public class PaymentLink {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_code", nullable = false, unique = true)
    private String orderCode;

    @Column(name = "link_url", nullable = false, length = 500)
    private String linkUrl;

    @Column(nullable = false)
    private Integer status = 1; // 1: NEW, 3: USED, 4: CANCELLED

    @Column(name = "time_expired", nullable = false)
    private LocalDateTime timeExpired;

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
