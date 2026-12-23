
import express from "express";
import cors from "cors";

import {
  urunleriOku,
  urunleriYaz,
  siparisleriOku,
  siparisleriYaz
} from "./depo.js";

import {
  KATEGORILER,
  DURUMLAR,
  urunDenetle,
  siparisDenetle,
  idGecerliMi,
  durumGecisiGecerliMi
} from "./denetim.js";

const app = express();
const PORT = process.env.PORT || 3000;

// CORS ayarları
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://sed098747-blip.github.io"
  ]
}));

app.use(express.json());

// Ana sayfa
app.get("/", (req, res) => {
  res.json({
    proje: "Şam Beach API",
    ogrenci: "Şehid Şemma",
    ogrenciNo: "260053023",
    ders: "BPR103 Web Tasarımı ve Kodlama",
    mesaj: "API başarıyla çalışıyor.",
    adresler: [
      "GET /api/urunler",
      "GET /api/urunler/istatistik",
      "GET /api/urunler/:id",
      "POST /api/urunler",
      "PUT /api/urunler/:id",
      "DELETE /api/urunler/:id",
      "GET /api/siparisler",
      "GET /api/siparisler/:id",
      "POST /api/siparisler",
      "PUT /api/siparisler/:id",
      "DELETE /api/siparisler/:id"
    ]
  });
});

// Ürünleri listeleme ve filtreleme
app.get("/api/urunler", async (req, res) => {
  let urunler = await urunleriOku();

  const {
    kategori,
    ara,
    vejetaryen,
    stokta,
    enFazlaFiyat,
    sirala
  } = req.query;

  if (kategori !== undefined) {
    if (!KATEGORILER.includes(kategori)) {
      return res.status(400).json({
        hata: "Geçersiz kategori."
      });
    }

    urunler = urunler.filter(
      u => u.kategori === kategori
    );
  }

  if (ara !== undefined) {
    if (typeof ara !== "string") {
      return res.status(400).json({
        hata: "Geçersiz arama değeri."
      });
    }

    const kelime = ara.trim().toLocaleLowerCase("tr-TR");

    urunler = urunler.filter(u =>
      u.ad.toLocaleLowerCase("tr-TR").includes(kelime) ||
      u.aciklama.toLocaleLowerCase("tr-TR").includes(kelime)
    );
  }

  if (vejetaryen !== undefined) {
    if (!["true", "false"].includes(vejetaryen)) {
      return res.status(400).json({
        hata: "Geçersiz vejetaryen filtresi."
      });
    }

    if (vejetaryen === "true") {
      urunler = urunler.filter(u => u.vejetaryen);
    }
  }

  if (stokta !== undefined) {
    if (!["true", "false"].includes(stokta)) {
      return res.status(400).json({
        hata: "Geçersiz stok filtresi."
      });
    }

    if (stokta === "true") {
      urunler = urunler.filter(u => u.stokta);
    }
  }

  if (enFazlaFiyat !== undefined) {
    const fiyat = Number(enFazlaFiyat);

    if (
      typeof enFazlaFiyat !== "string" ||
      enFazlaFiyat.trim() === "" ||
      !Number.isFinite(fiyat) ||
      fiyat < 0
    ) {
      return res.status(400).json({
        hata: "Geçersiz fiyat değeri."
      });
    }

    urunler = urunler.filter(
      u => u.fiyat <= fiyat
    );
  }

  if (sirala !== undefined) {
    if (sirala === "fiyat-artan") {
      urunler.sort((a, b) => a.fiyat - b.fiyat);
    } else if (sirala === "fiyat-azalan") {
      urunler.sort((a, b) => b.fiyat - a.fiyat);
    } else {
      return res.status(400).json({
        hata: "Geçersiz sıralama seçeneği."
      });
    }
  }

  res.json(urunler);
});

// Ürün istatistikleri
app.get("/api/urunler/istatistik", async (req, res) => {
  const urunler = await urunleriOku();

  const toplamUrun = urunler.length;

  const toplamFiyat = urunler.reduce(
    (toplam, urun) => toplam + urun.fiyat,
    0
  );

  const ortalamaFiyat = toplamUrun > 0
    ? Math.round(toplamFiyat / toplamUrun)
    : 0;

  const stoktaOlmayan = urunler.filter(
    u => !u.stokta
  ).length;

  const kategoriDagilimi = {};

  KATEGORILER.forEach(kategori => {
    kategoriDagilimi[kategori] = urunler.filter(
      u => u.kategori === kategori
    ).length;
  });

  res.json({
    toplamUrun,
    ortalamaFiyat,
    stoktaOlmayan,
    kategoriDagilimi
  });
});

// ID ile ürün getirme
app.get("/api/urunler/:id", async (req, res) => {
  if (!idGecerliMi(req.params.id)) {
    return res.status(400).json({
      hata: "Geçersiz ürün ID."
    });
  }

  const urunler = await urunleriOku();

  const urun = urunler.find(
    u => u.id === Number(req.params.id)
  );

  if (!urun) {
    return res.status(404).json({
      hata: "Ürün bulunamadı."
    });
  }

  res.json(urun);
});

// Yeni ürün ekleme
app.post("/api/urunler", async (req, res) => {
  const hatalar = urunDenetle(req.body);

  if (hatalar.length > 0) {
    return res.status(400).json({
      hata: "Ürün bilgileri geçersiz.",
      ayrintilar: hatalar
    });
  }

  const urunler = await urunleriOku();

  const yeniId = Math.max(
    0,
    ...urunler.map(u => u.id)
  ) + 1;

  const yeniUrun = {
    id: yeniId,
    ad: req.body.ad.trim(),
    kategori: req.body.kategori,
    fiyat: req.body.fiyat,
    aciklama: req.body.aciklama,
    vejetaryen: req.body.vejetaryen,
    stokta: req.body.stokta
  };

  urunler.push(yeniUrun);
  await urunleriYaz(urunler);

  res.status(201).json(yeniUrun);
});

// Ürün güncelleme
app.put("/api/urunler/:id", async (req, res) => {
  if (!idGecerliMi(req.params.id)) {
    return res.status(400).json({
      hata: "Geçersiz ürün ID."
    });
  }

  const urunler = await urunleriOku();

  const index = urunler.findIndex(
    u => u.id === Number(req.params.id)
  );

  if (index === -1) {
    return res.status(404).json({
      hata: "Ürün bulunamadı."
    });
  }

  const hatalar = urunDenetle(req.body);

  if (hatalar.length > 0) {
    return res.status(400).json({
      hata: "Ürün bilgileri geçersiz.",
      ayrintilar: hatalar
    });
  }

  urunler[index] = {
    id: Number(req.params.id),
    ad: req.body.ad.trim(),
    kategori: req.body.kategori,
    fiyat: req.body.fiyat,
    aciklama: req.body.aciklama,
    vejetaryen: req.body.vejetaryen,
    stokta: req.body.stokta
  };

  await urunleriYaz(urunler);

  res.json(urunler[index]);
});

// Ürün silme
app.delete("/api/urunler/:id", async (req, res) => {
  if (!idGecerliMi(req.params.id)) {
    return res.status(400).json({
      hata: "Geçersiz ürün ID."
    });
  }

  const urunler = await urunleriOku();

  const index = urunler.findIndex(
    u => u.id === Number(req.params.id)
  );

  if (index === -1) {
    return res.status(404).json({
      hata: "Ürün bulunamadı."
    });
  }

  urunler.splice(index, 1);

  await urunleriYaz(urunler);

  res.status(204).end();
});



// Siparişleri listeleme
app.get("/api/siparisler", async (req, res) => {
  let siparisler = await siparisleriOku();

  const { durum } = req.query;

  if (durum !== undefined) {
    if (!DURUMLAR.includes(durum)) {
      return res.status(400).json({
        hata: "Geçersiz sipariş durumu."
      });
    }

    siparisler = siparisler.filter(
      s => s.durum === durum
    );
  }

  siparisler.sort((a, b) => b.id - a.id);

  res.json(siparisler);
});

// ID ile sipariş getirme
app.get("/api/siparisler/:id", async (req, res) => {
  if (!idGecerliMi(req.params.id)) {
    return res.status(400).json({
      hata: "Geçersiz sipariş ID."
    });
  }

  const siparisler = await siparisleriOku();

  const siparis = siparisler.find(
    s => s.id === Number(req.params.id)
  );

  if (!siparis) {
    return res.status(404).json({
      hata: "Sipariş bulunamadı."
    });
  }

  res.json(siparis);
});

// Yeni sipariş oluşturma
app.post("/api/siparisler", async (req, res) => {
  const urunler = await urunleriOku();
  const siparisler = await siparisleriOku();

  const hatalar = siparisDenetle(
    req.body,
    urunler
  );

  if (hatalar.length > 0) {
    return res.status(400).json({
      hata: "Sipariş bilgileri geçersiz.",
      ayrintilar: hatalar
    });
  }

  const yeniId = Math.max(
    0,
    ...siparisler.map(s => s.id)
  ) + 1;

  const kalemler = req.body.kalemler.map(kalem => {
    const urun = urunler.find(
      u => u.id === kalem.urunId
    );

    return {
      urunId: urun.id,
      ad: urun.ad,
      fiyat: urun.fiyat,
      adet: kalem.adet,
      araToplam: urun.fiyat * kalem.adet
    };
  });

  const toplam = kalemler.reduce(
    (sonuc, kalem) => sonuc + kalem.araToplam,
    0
  );

  const yeniSiparis = {
    id: yeniId,
    masaNo: req.body.masaNo,
    kalemler,
    toplam,
    durum: "hazirlaniyor",
    tarih: new Date().toISOString()
  };

  siparisler.push(yeniSiparis);

  await siparisleriYaz(siparisler);

  res.status(201).json(yeniSiparis);
});

// Sipariş durumunu güncelleme
app.put("/api/siparisler/:id", async (req, res) => {
  if (!idGecerliMi(req.params.id)) {
    return res.status(400).json({
      hata: "Geçersiz sipariş ID."
    });
  }

  const siparisler = await siparisleriOku();

  const index = siparisler.findIndex(
    s => s.id === Number(req.params.id)
  );

  if (index === -1) {
    return res.status(404).json({
      hata: "Sipariş bulunamadı."
    });
  }

  const yeniDurum = req.body?.durum;

  if (!DURUMLAR.includes(yeniDurum)) {
    return res.status(400).json({
      hata: "Geçersiz sipariş durumu."
    });
  }

  if (!durumGecisiGecerliMi(
    siparisler[index].durum,
    yeniDurum
  )) {
    return res.status(400).json({
      hata: "Bu durum geçişine izin verilmiyor."
    });
  }

  siparisler[index].durum = yeniDurum;

  await siparisleriYaz(siparisler);

  res.json(siparisler[index]);
});

// Sipariş iptal etme
app.delete("/api/siparisler/:id", async (req, res) => {
  if (!idGecerliMi(req.params.id)) {
    return res.status(400).json({
      hata: "Geçersiz sipariş ID."
    });
  }

  const siparisler = await siparisleriOku();

  const index = siparisler.findIndex(
    s => s.id === Number(req.params.id)
  );

  if (index === -1) {
    return res.status(404).json({
      hata: "Sipariş bulunamadı."
    });
  }

  if (siparisler[index].durum !== "hazirlaniyor") {
    return res.status(400).json({
      hata: "Bu sipariş artık iptal edilemez."
    });
  }

  siparisler.splice(index, 1);

  await siparisleriYaz(siparisler);

  res.status(204).end();
});

// Bulunamayan adresler
app.use((req, res) => {
  res.status(404).json({
    hata: "İstenen adres bulunamadı."
  });
});

// Genel hata yönetimi
app.use((err, req, res, next) => {
  console.error(err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      hata: "Geçersiz JSON formatı."
    });
  }

  res.status(500).json({
    hata: "Sunucuda beklenmeyen bir hata oluştu."
  });
});

// Sunucuyu başlatma
app.listen(PORT, () => {
  console.log("=================================");
  console.log("ŞAM BEACH API");
  console.log("Öğrenci: Şehid Şemma");
  console.log("Öğrenci No: 260053023");
  console.log("BPR103 Ödev 2");
  console.log(`http://localhost:${PORT}`);
  console.log("=================================");
});
