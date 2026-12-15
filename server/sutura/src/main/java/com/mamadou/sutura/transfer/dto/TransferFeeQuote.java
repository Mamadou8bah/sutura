package com.mamadou.sutura.transfer.dto;

import java.math.BigDecimal;

public record TransferFeeQuote(
        BigDecimal amount,
        BigDecimal feeAmount,
        BigDecimal totalDebitAmount,
        BigDecimal recipientAmount,
        String currency
) {
}
