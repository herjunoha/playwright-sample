// Tugas 4.2 — penulisan ulang bagian paling berbahaya dari script buatan AI (TypeScript):
//   (1) tes registrasi yang assertion-nya tidak bisa gagal
//   (2) tes pembelian dengan try/catch + waitForTimeout
//
// Mandiri: tidak mengimpor './app'. Alamat dibaca seperti app.js:
//   TOKO_URL atau, jika kosong, file toko-mini.html
//   satu tingkat di atas folder tempat file ini diletakkan.
//
// Penempatan: salin ke  <project starter>/tests/  (folder yang satu tingkat di atasnya
// berisi toko-mini.html), lalu jalankan:   npx playwright test tugas-4-2-script-rewrite
// Atau letakkan di mana saja dan jalankan dengan TOKO_URL=<alamat aplikasi>.
import { test, expect, type Page } from '@playwright/test';
import * as path from 'path';
import { pathToFileURL } from 'url';

const tokoUrlEnv: string | undefined = process.env.TOKO_URL;
const urlApp: string =
  tokoUrlEnv || pathToFileURL(path.join(__dirname, '..', 'toko-mini.html')).href;

type DataRegistrasi = {
  nama: string;
  email: string;
  password: string;
  usia: string;
};

// Format rupiah sama dengan tampilan aplikasi ("Rp1.700.000"), ditulis sendiri
// agar tidak bergantung pada ICU Node dan bukan memakai rumus aplikasi.
const rp = (n: number): string => 'Rp' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const angka = (teks: string): number => Number(teks.replace(/\D/g, ''));

// Halaman baru untuk setiap tes (fixture `page`), tidak ada state yang terbawa.
test.beforeEach(async ({ page }) => {
  await page.goto(urlApp);
});

async function isiDanDaftar(page: Page, data: DataRegistrasi): Promise<void> {
  await page.locator('#nama').fill(data.nama);
  await page.locator('#email').fill(data.email);
  await page.locator('#password').fill(data.password);
  await page.locator('#usia').fill(data.usia);
  await page.locator('#btn-daftar').click();
}

test.describe('Registrasi', () => {
  test('registrasi berhasil dengan data valid dan email baru', async ({ page }) => {
    await isiDanDaftar(page, {
      nama: 'Citra Lestari',
      email: 'citra.lestari@mail.com', // BUKAN andi@/budi@mail.com (sudah terdaftar)
      password: 'rahasia123',
      usia: '25',
    });
    // Teks penuh, bukan toBeTruthy. toHaveText auto-retry; kelas "ok" ikut diperiksa
    // karena registrasi sinkron (tidak ada pesan "memproses" yang sudah berkelas ok).
    await expect(page.locator('#pesan-registrasi')).toHaveText('Registrasi berhasil');
    await expect(page.locator('#pesan-registrasi')).toHaveClass(/\bok\b/);
  });

  test('email yang sudah terdaftar ditolak', async ({ page }) => {
    await isiDanDaftar(page, {
      nama: 'Budi',
      email: 'budi@mail.com',
      password: 'rahasia123',
      usia: '25',
    });
    await expect(page.locator('#pesan-registrasi')).toHaveText('Email sudah terdaftar');
    await expect(page.locator('#pesan-registrasi')).toHaveClass(/\berror\b/);
  });
});

test.describe('Pembelian', () => {
  test('beli 2 Keyboard: saldo berkurang sesuai total dan pesanan masuk riwayat', async ({ page }) => {
    const HARGA_KEYBOARD = 150000; // dari tabel produk di halaman, bukan dari rumus aplikasi
    const QTY = 2;
    const TOTAL = HARGA_KEYBOARD * QTY; // 300.000 (di bawah 500.000, tanpa diskon)

    const saldoAwal: number = angka(await page.locator('#saldo').innerText());
    expect(saldoAwal).toBeGreaterThan(TOTAL); // prasyarat: saldo cukup

    // Tombol dan input dicari lewat id, bukan posisi baris/kolom.
    await page.locator('#qty-1').fill(String(QTY));
    await page.locator('#tambah-1').click();

    // Pastikan barang benar-benar masuk keranjang sebelum bayar.
    await expect(page.locator('#isi-keranjang')).toContainText('Keyboard');
    await expect(page.locator('#total')).toHaveText(rp(TOTAL));

    await page.locator('#btn-bayar').click();

    // Menunggu kondisi, bukan waktu: toHaveText mengulang sampai 800 ms simulasi server selesai.
    // Tidak memeriksa kelas "ok": kelas itu sudah terpasang pada pesan "Memproses pembayaran...".
    await expect(page.locator('#pesan-checkout')).toHaveText('Pembayaran berhasil');

    // Saldo = saldo sebelum - total (harga x qty, dihitung terpisah dari aplikasi).
    await expect(page.locator('#saldo')).toHaveText(rp(saldoAwal - TOTAL));

    // Pesanan baru muncul di riwayat dengan total yang benar.
    await expect(page.locator('#riwayat li')).toHaveCount(1);
    await expect(page.locator('#riwayat li').first()).toHaveText('Pesanan #1 - ' + rp(TOTAL));

    // Keranjang kosong setelah bayar.
    await expect(page.locator('#isi-keranjang tr')).toHaveCount(0);
  });
});
