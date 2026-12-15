import { t } from "../../lib/i18n";

const items = [
  { key: "menu.icedLatte", price: "$3.50", available: true },
  { key: "menu.hotLatte", price: "$3.00", available: true },
  { key: "menu.coldBrew", price: "$3.25", available: false },
  { key: "menu.croissant", price: "$2.00", available: true },
];

export default function MenuPage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 32 }}>
      <h1>{t("menu.title")}</h1>
      <p>{t("menu.subtitle")}</p>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {items.map((item) => (
          <li key={item.key} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid #eee" }}>
            <span>{t(item.key)}</span>
            <span>
              {item.price}{" "}
              {item.available ? (
                <button>Add to cart</button>
              ) : (
                <em>Sold out</em>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: 24 }}>Ask our barista about today's single origin.</p>
    </main>
  );
}
