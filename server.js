const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios'); // Untuk mengirim HTTP request ke Telegram
const FormData = require('form-data'); // Untuk membuat form pengiriman file
const db = require('./database/backend');

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// PENGATURAN TELEGRAM BOT KADOKUN CLOUD
// ==========================================
const TELEGRAM_BOT_TOKEN = '8759050633:AAFo2j1zVZzRj1wPq432hviZlHsjb3h7buk'; 
const TELEGRAM_CHAT_ID = '-1003749959523';
// ==========================================

// Buat folder sementara jika belum ada
const tempDir = path.join(__dirname, 'temp_uploads');
if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir);
}

// Konfigurasi Multer untuk simpan file SEBENTAR SAJA di komputer (temp)
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'temp_uploads/');
    },
    filename: function (req, file, cb) {
        // Beri nama unik agar file tidak tertimpa jika ada yang upload bersamaan
        cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '_'));
    }
});
const upload = multer({ storage: storage });

// Sajikan file statis (Frontend HTML/CSS/JS)
app.use(express.static(path.join(__dirname, 'public')));

// API Endpoint untuk Upload File
app.post('/api/upload', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Tidak ada file yang diunggah.' });
    }

    const filePath = req.file.path;

    try {
        console.log(`[Proses] Mengirim ${req.file.originalname} ke Telegram...`);

        // Siapkan form data untuk dikirim ke API Telegram
        const form = new FormData();
        form.append('chat_id', TELEGRAM_CHAT_ID);
        form.append('document', fs.createReadStream(filePath)); // Kirim sebagai dokumen

        // URL API Telegram
        const telegramApiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`;

        // Kirim HTTP POST request ke Telegram menggunakan Axios
        const telegramResponse = await axios.post(telegramApiUrl, form, {
            headers: {
                ...form.getHeaders() // Header wajib untuk FormData
            },
            // Tambahkan timeout agar tidak menggantung jika koneksi lambat
            timeout: 60000 // 60 detik
        });

        // Ambil ID unik dari Telegram
        const telegramData = telegramResponse.data.result;
        const fileId = telegramData.document.file_id; 
        const messageId = telegramData.message_id;

        // PENTING: Hapus file lokal setelah berhasil terkirim ke Telegram
        // Ini memastikan hardisk server/komputer Anda tidak akan pernah penuh!
        fs.unlinkSync(filePath);
        console.log(`[Sukses] File terkirim! (File lokal dihapus) -> ID Telegram: ${fileId}`);

        // Catat ke database lokal (db.json)
        const fileRecord = {
            originalName: req.file.originalname,
            mimetype: req.file.mimetype,
            size: req.file.size,
            telegram_file_id: fileId,
            telegram_message_id: messageId
        };

        db.saveRecord(fileRecord);

        // Beri tahu frontend (index.html) bahwa upload berhasil 100%
        res.status(200).json({
            success: true,
            message: 'File berhasil disimpan permanen di Telegram Cloud!',
            data: fileRecord
        });

    } catch (error) {
        // Tangani Error (misal: koneksi putus, file terlalu besar untuk Telegram)
        console.error('[Error] Gagal mengirim ke Telegram:', error.message);
        
        // Hapus file lokal jika gagal terkirim agar tidak menjadi sampah
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`[Info] File lokal dihapus karena gagal terkirim.`);
        }

        res.status(500).json({ 
            success: false, 
            message: 'Gagal mengunggah ke Telegram. Coba lagi.' 
        });
    }
});

// Jalankan Server
app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🚀 Kadokun Cloud (Telegram Edition) Aktif!`);
    console.log(`🌐 Akses Web: http://localhost:${PORT}`);
    console.log(`📂 Grup Tujuan: Kadokun Clouds Storage`);
    console.log(`=========================================`);
});