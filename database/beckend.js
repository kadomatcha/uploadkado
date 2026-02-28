const fs = require('fs');
const path = require('path');

// Menentukan lokasi file database (kita pakai file JSON bernama db.json)
const dbPath = path.join(__dirname, 'db.json');

// Inisialisasi Database: Jika db.json belum ada, buatkan file baru dengan array kosong []
if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify([]));
    console.log('[Database] File db.json baru telah dibuat.');
}

// Fungsi untuk menyimpan data file baru ke dalam db.json
function saveRecord(fileData) {
    try {
        // 1. Baca data yang sudah ada di db.json
        const currentData = fs.readFileSync(dbPath, 'utf8');
        const db = JSON.parse(currentData);

        // 2. Buat format data baru yang akan disimpan (tambahkan ID dan Waktu)
        const newRecord = {
            id: Date.now().toString(),
            ...fileData, // Memasukkan data dari server.js (nama file, id telegram, dll)
            uploadedAt: new Date().toISOString()
        };

        // 3. Masukkan data baru ke dalam daftar
        db.push(newRecord);

        // 4. Simpan kembali daftar tersebut ke file db.json
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
        console.log(`[Database] Info file "${fileData.originalName}" berhasil dicatat.`);
        
        return true;
    } catch (error) {
        console.error('[Database Error] Gagal mencatat data ke db.json:', error.message);
        return false;
    }
}

// Fungsi tambahan untuk mengambil semua data (jika nanti Anda ingin membuat halaman Galeri File)
function getAllRecords() {
    try {
        const data = fs.readFileSync(dbPath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('[Database Error] Gagal membaca data:', error.message);
        return [];
    }
}

// Mengekspor fungsi agar bisa dipanggil oleh server.js
module.exports = {
    saveRecord,
    getAllRecords
};