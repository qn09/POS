package com.pos.payment.entity.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "merchant")
@Data
public class Merchant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "business_registration_number", nullable = false, unique = true)
    private String businessRegistrationNumber;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "secret_key", nullable = false)
    private String secretKey;

    @Column(nullable = false)
    private Integer status = 1; // 1: NEW, 2: ACTIVE, 3: LOCKED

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
