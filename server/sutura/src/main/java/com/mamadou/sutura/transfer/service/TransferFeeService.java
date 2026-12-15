package com.mamadou.sutura.transfer.service;

import com.mamadou.sutura.user.enums.Role;
import com.mamadou.sutura.wallet.entity.Wallet;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Service;

@Service
public class TransferFeeService {
    public static final BigDecimal RATE = new BigDecimal("0.007");
    private static final BigDecimal ZERO_FEE = new BigDecimal("0.0000");

    public BigDecimal calculate(Wallet source, Wallet destination, BigDecimal amount) {
        if (source.getUser().getRole() != Role.USER || destination.getUser().getRole() != Role.USER) {
            return ZERO_FEE;
        }
        return amount.multiply(RATE).setScale(4, RoundingMode.HALF_UP);
    }

    public String revenueAccountCode(String currency) {
        return "PLATFORM:TRANSFER_FEE_REVENUE:" + currency.toUpperCase();
    }
}
