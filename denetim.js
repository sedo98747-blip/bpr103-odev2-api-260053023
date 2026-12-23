export const KATEGORILER = [
  "kahve",
  "soguk-icecek",
  "tatli",
  "atistirmalik",
  "ana-yemek"
];

export const DURUMLAR = [
  "hazirlaniyor",
  "hazir",
  "teslim-edildi"
];

// ID kontrolü
export function idGecerliMi(id) {
  return /^\d+$/.test(String(id)) &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) > 0;
}

// Ürün kontrolü
export function urunDenetle(urun) {
  const hatalar = [];

  if (!urun || typeof urun !== "object" ||
      Array.isArray(urun)) {
    return ["Geçerli bir ürün nesnesi giriniz."];
  }

  if (
    typeof urun.ad !== "string" ||
    urun.ad.trim().length < 2 ||
    urun.ad.trim().length > 40
  ) {
    hatalar.push("Ürün adı 2-40 karakter olmalıdır.");
  }

  if (!KATEGORILER.includes(urun.kategori)) {
    hatalar.push("Geçersiz kategori.");
  }

  if (
    !Number.isInteger(urun.fiyat) ||
    urun.fiyat < 1 ||
    urun.fiyat > 2000
  ) {
    hatalar.push("Fiyat 1-2000 arasında tam sayı olmalıdır.");
  }

  if (
    typeof urun.aciklama !== "string" ||
    urun.aciklama.length > 200
  ) {
    hatalar.push("Açıklama en fazla 200 karakter olmalıdır.");
  }

  if (typeof urun.vejetaryen !== "boolean") {
    hatalar.push("Vejetaryen bilgisi true veya false olmalıdır.");
  }

  if (typeof urun.stokta !== "boolean") {
    hatalar.push("Stok bilgisi true veya false olmalıdır.");
  }

  return hatalar;
}

// Sipariş kontrolü
export function siparisDenetle(siparis, urunler) {
  const hatalar = [];

  if (!siparis || typeof siparis !== "object" ||
      Array.isArray(siparis)) {
    return ["Geçerli bir sipariş nesnesi giriniz."];
  }

  if (
    !Number.isInteger(siparis.masaNo) ||
    siparis.masaNo < 1 ||
    siparis.masaNo > 30
  ) {
    hatalar.push("Masa numarası 1-30 arasında olmalıdır.");
  }

  if (
    !Array.isArray(siparis.kalemler) ||
    siparis.kalemler.length === 0
  ) {
    hatalar.push("Sipariş en az bir ürün içermelidir.");
    return hatalar;
  }

  const kullanilanIdler = new Set();

  siparis.kalemler.forEach((kalem, index) => {
    const konum = `kalemler[${index}]`;

    if (!kalem || typeof kalem !== "object") {
      hatalar.push(`${konum}: Geçersiz sipariş kalemi.`);
      return;
    }

    if (
      !Number.isInteger(kalem.urunId) ||
      kalem.urunId <= 0
    ) {
      hatalar.push(`${konum}: Geçersiz ürün ID.`);
    } else {
      const urun = urunler.find(
        u => u.id === kalem.urunId
      );

      if (!urun) {
        hatalar.push(`${konum}: Ürün bulunamadı.`);
      } else if (!urun.stokta) {
        hatalar.push(`${konum}: Ürün stokta yok.`);
      }

      if (kullanilanIdler.has(kalem.urunId)) {
        hatalar.push(`${konum}: Aynı ürün tekrar eklenemez.`);
      }

      kullanilanIdler.add(kalem.urunId);
    }

    if (
      !Number.isInteger(kalem.adet) ||
      kalem.adet < 1 ||
      kalem.adet > 10
    ) {
      hatalar.push(`${konum}: Adet 1-10 arasında olmalıdır.`);
    }
  });

  return hatalar;
}

// Sipariş durum geçişi kontrolü
export function durumGecisiGecerliMi(eski, yeni) {
  return (
    (eski === "hazirlaniyor" && yeni === "hazir") ||
    (eski === "hazir" && yeni === "teslim-edildi")
  );
}
