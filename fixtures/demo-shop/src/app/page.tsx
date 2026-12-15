import Link from "next/link";
import { t } from "../lib/i18n";

export default function Home() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 32 }}>
      <nav style={{ display: "flex", gap: 16 }}>
        <Link href="/">{t("nav.home")}</Link>
        <Link href="/menu">{t("nav.menu")}</Link>
        <Link href="/checkout">{t("nav.checkout")}</Link>
      </nav>
      <h1>{t("hero.title")}</h1>
      <p>{t("hero.subtitle")}</p>
      <Link href="/menu" style={{ background: "#1f6f43", color: "white", padding: "10px 18px", borderRadius: 6 }}>
        Order now
      </Link>
      <p style={{ marginTop: 24 }}>Open daily 7:00 - 19:00</p>
      <p>Free wifi and good seats upstairs.</p>
    </main>
  );
}
