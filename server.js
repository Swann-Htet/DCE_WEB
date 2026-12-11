// Local development server: same API as Vercel, plus static files and page routes.
const path = require('path');
const fs = require('fs');
const express = require('express');

if (fs.existsSync(path.join(__dirname, '.env'))) process.loadEnvFile(path.join(__dirname, '.env'));

const api = require('./lib/app');
const PUBLIC = path.join(__dirname, 'public');
const app = express();

app.use(express.static(PUBLIC, { extensions: ['html'] }));
app.use(api);
app.get(/^\/admin(\/.*)?$/, (req, res) => res.sendFile(path.join(PUBLIC, 'admin', 'index.html')));
app.get(/.*/, (req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`DCE website: http://localhost:${PORT}   admin: http://localhost:${PORT}/admin`));
