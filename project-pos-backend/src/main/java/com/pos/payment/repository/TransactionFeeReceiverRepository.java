package com.pos.payment.repository;

import com.pos.payment.entity.model.TransactionFeeReceiver;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface TransactionFeeReceiverRepository extends JpaRepository<TransactionFeeReceiver, Long> {
    Optional<TransactionFeeReceiver> findByCheckoutOrderId(Long checkoutOrderId);
}
