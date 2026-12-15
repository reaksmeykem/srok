import { t } from "../../lib/i18n";

export default function CheckoutPage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 32 }}>
      <h1>{t("checkout.title")}</h1>
      <h2>Order summary</h2>
      <ul>
        <li>2 × Iced latte — $7.00</li>
        <li>1 × Butter croissant — $2.00</li>
      </ul>
      <p>Subtotal: $9.00</p>
      <p>Delivery: $1.50</p>
      <p style={{ color: "#1f6f43" }}>Free delivery over $10</p>
      <h2>Total: $10.50</h2>
      <button style={{ padding: "12px 24px", background: "#1f6f43", color: "white", border: 0, borderRadius: 6 }}>
        Place order
      </button>
      <p style={{ marginTop: 16 }}>Pay with ABA or Wing when the rider arrives.</p>
    </main>
  );
}
