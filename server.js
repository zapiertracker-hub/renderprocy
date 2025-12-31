const express = require('express');
const http = require('http');
const app = express();
const port = process.env.PORT || 3000;

const TARGET_IP = '154.6.241.50';
const TARGET_HOST = 'bteg2025.me';
const TARGET_PORT = 80;

// 1. Handle CORS
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', '*');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// 2. Proxy Logic
app.all('*', (req, res) => {
    const options = {
        hostname: TARGET_IP,
        port: TARGET_PORT,
        path: req.url,
        method: req.method,
        headers: {
            ...req.headers,
            'Host': TARGET_HOST,
            'User-Agent': 'IPTV Smarters Pro',
            'Connection': 'keep-alive'
        }
    };

    // Remove headers that might cause issues
    delete options.headers['host'];
    delete options.headers['content-length'];
    delete options.headers['connection'];

    const proxyReq = http.request(options, (proxyRes) => {
        res.status(proxyRes.statusCode);

        // Forward headers
        Object.keys(proxyRes.headers).forEach(key => {
            if (['content-type', 'content-disposition', 'content-length'].includes(key.toLowerCase())) {
                res.setHeader(key, proxyRes.headers[key]);
            }
        });

        proxyRes.pipe(res);
    });

    proxyReq.on('error', (e) => {
        res.status(502).json({ error: 'Proxy Error', message: e.message });
    });

    req.pipe(proxyReq);
});

app.listen(port, () => {
    console.log(`Proxy running on port ${port}`);
});
