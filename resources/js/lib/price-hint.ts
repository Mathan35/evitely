/**
 * Approximate dollar value of a rupee price. Display only: every charge is made in INR.
 * Keep in step with app/Support/PriceHint.php.
 */
export function approxUsd(paise: number, inrPerUsd: number | null | undefined): string | null {
    if (!inrPerUsd || inrPerUsd <= 0) {
        return null;
    }

    const usd = paise / 100 / inrPerUsd;

    if (usd < 0.01) {
        return null;
    }
    if (usd < 1) {
        return `about $${usd.toFixed(2)}`;
    }
    if (usd < 9.95) {
        return `about $${(Math.round(usd * 10) / 10).toFixed(2)}`;
    }

    return `about $${Math.round(usd).toLocaleString('en-US')}`;
}

export const INR_CHARGE_NOTE = 'Charged in INR. Your bank sets the final rate.';
