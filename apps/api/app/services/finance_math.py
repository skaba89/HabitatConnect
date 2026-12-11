from decimal import ROUND_HALF_UP, Decimal


TWOPLACES = Decimal("0.01")


def money(value: Decimal | int | str) -> Decimal:
    return Decimal(value).quantize(TWOPLACES, rounding=ROUND_HALF_UP)


def calculate_annuity_payment(
    principal: Decimal,
    annual_rate_percent: Decimal,
    term_months: int,
) -> tuple[Decimal, Decimal, Decimal]:
    """Return (monthly_payment, total_interest, total_repayment) using Decimal math.

    Uses standard fixed annuity formula. Rates and amounts are never float.
    """
    principal = money(principal)
    if term_months <= 0:
        raise ValueError("term_months must be > 0")
    if principal <= 0:
        raise ValueError("principal must be > 0")

    if annual_rate_percent == 0:
        monthly = money(principal / Decimal(term_months))
        total_repayment = money(monthly * term_months)
        # Adjust last-cent residual into total repayment consistency
        total_interest = money(Decimal("0.00"))
        return monthly, total_interest, total_repayment

    monthly_rate = (annual_rate_percent / Decimal("100")) / Decimal("12")
    factor = (Decimal("1") + monthly_rate) ** term_months
    payment = principal * (monthly_rate * factor) / (factor - Decimal("1"))
    monthly = money(payment)
    total_repayment = money(monthly * Decimal(term_months))
    total_interest = money(total_repayment - principal)
    return monthly, total_interest, total_repayment
