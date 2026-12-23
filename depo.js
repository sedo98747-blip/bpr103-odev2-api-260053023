
import { readFile, writeFile } from "node:fs/promises";

const urunDosyasi = new URL(
  "./urunler.json",
  import.meta.url
);

const siparisDosyasi = new URL(
  "./siparisler.json",
  import.meta.url
);

// Ürünleri okuma
export async function urunleriOku() {
  const veri = await readFile(urunDosyasi, "utf8");
  return JSON.parse(veri);
}

// Ürünleri kaydetme
export async function urunleriYaz(urunler) {
  await writeFile(
    urunDosyasi,
    JSON.stringify(urunler, null, 2),
    "utf8"
  );
}

// Siparişleri okuma
export async function siparisleriOku() {
  const veri = await readFile(siparisDosyasi, "utf8");
  return JSON.parse(veri);
}

// Siparişleri kaydetme
export async function siparisleriYaz(siparisler) {
  await writeFile(
    siparisDosyasi,
    JSON.stringify(siparisler, null, 2),
    "utf8"
  );
}
