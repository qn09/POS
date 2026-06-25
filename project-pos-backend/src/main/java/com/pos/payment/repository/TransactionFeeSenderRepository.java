package com.pos.payment.repository;

import com.pos.payment.entity.model.TransactionFeeSender;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface TransactionFeeSenderRepository extends JpaRepository<TransactionFeeSender, Long> {
    Optional<TransactionFeeSender> findByCheckoutOrderId(Long checkoutOrderId);
}
