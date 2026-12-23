export const DEFAULT_WHATSAPP_NUMBER = "+91 94046 74152";
export const DEFAULT_WHATSAPP_MESSAGE =
  "Hello IND SMM Support, I need assistance with my account or order.";

export function buildWhatsappHref(
  phoneNumber: string = DEFAULT_WHATSAPP_NUMBER,
  message?: string
): string {
  const digitsOnly = phoneNumber.replace(/\D/g, "");
  const normalized =
    digitsOnly.length === 10
      ? `91${digitsOnly}`
      : digitsOnly || "919404674152";
  const text = encodeURIComponent(message || DEFAULT_WHATSAPP_MESSAGE);
  return `https://wa.me/${normalized}?text=${text}`;
}

export function WhatsAppIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.51 2 2 6.48 2 12c0 1.98.58 3.91 1.67 5.56L2.02 22l4.59-1.51A9.98 9.98 0 0 0 12.04 22c5.52 0 10-4.48 10-10S17.56 2 12.04 2Zm5.82 14.13c-.24.68-1.42 1.3-1.97 1.38-.51.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.6-1.21-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.15.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.08.13.08.73-.17 1.41Z" />
    </svg>
  );
}
