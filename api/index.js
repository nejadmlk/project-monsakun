// Mengimpor instance aplikasi Express dari server.js utama
const app = require('../server');

// Mengekspor aplikasi Express sebagai Vercel Serverless Function
module.exports = app;
