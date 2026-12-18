export function digitsOnly(value) {
  return value.replace(/\D/g, "");
}

export function formatCardNumber(value) {
  const digits = digitsOnly(value).slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

export function detectCardType(value) {
  const digits = digitsOnly(value);
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  return "Card";
}

export function luhnCheck(number) {
  const digits = digitsOnly(number);
  if (!digits) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function validateField(name, value, cardType = "Card") {
  const clean = String(value ?? "").trim();
  if (name === "cardholder") {
    if (!clean) return "Enter the cardholder name.";
    if (!/^[a-zA-Z][a-zA-Z .'-]{1,48}$/.test(clean)) return "Use at least 2 letters.";
  }
  if (name === "cardNumber") {
    const digits = digitsOnly(clean);
    const expectedLength = cardType === "Amex" ? 15 : 16;
    if (!digits) return "Enter your card number.";
    if (digits.length !== expectedLength) return `Enter all ${expectedLength} digits.`;
    if (!luhnCheck(digits)) return "Please enter a valid card number.";
  }
  if (name === "expiry") {
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(clean)) return "Use MM/YY format.";
    const [month, year] = clean.split("/").map(Number);
    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    if (year < currentYear || (year === currentYear && month < now.getMonth() + 1)) return "This card has expired.";
  }
  if (name === "cvv") {
    const required = cardType === "Amex" ? 4 : 3;
    if (!new RegExp(`^\\d{${required}}$`).test(clean)) return `CVV must contain ${required} digits.`;
  }
  if (name === "amount") {
    if (!clean || !Number.isFinite(Number(clean)) || Number(clean) <= 0) return "Enter an amount greater than zero.";
    if (Number(clean) > 1000000) return "Amount must be less than 1,000,000.";
  }
  return "";
}

export function validateForm(form, cardType) {
  return Object.fromEntries(
    ["cardholder", "cardNumber", "expiry", "cvv", "amount"].map((field) => [
      field, validateField(field, form[field], cardType)
    ])
  );
}