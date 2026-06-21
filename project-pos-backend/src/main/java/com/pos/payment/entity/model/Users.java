package com.pos.payment.entity.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
public class Users {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(name = "full_name")
    private String fullName;

    @Column(nullable = false)
    private String role = "ROLE_MERCHANT"; // ROLE_MERCHANT, ROLE_ADMIN

    @Column(nullable = false)
    private Integer status = 1; // 1: ACTIVE, 2: LOCKED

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
