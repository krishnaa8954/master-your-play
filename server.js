const http = require('http');
 const fs = require('fs');
 const os = require('os');
 const path = require('path');
 const PORT = 3000;
    const LOG_FILE = path.join(__dirname, 'visitors.log');
    const BACKUP_FILE = path.join(__dirname, 'backup.log');
    function ensureLogFileExists() {
      try {
        fs.closeSync(fs.openSync(LOG_FILE, 'a'));
      } catch (err) {
        console.error('Unable to ensure log file exists:', err);
      }
    }
    function sendJson(res, data, statusCode = 200) {
        const body = JSON.stringify(data);
        res.writeHead(statusCode, {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
        });
        res.end(body);
    }
    function sendText(res, text, statusCode = 200) {
        res.writeHead(statusCode, {
            'Content-Type': 'text/plain; charset=utf-8',
            'Content-Length': Buffer.byteLength(text),
        });
        res.end(text);
    }
    function handleUpdateUser(req, res) {
        const entry = `Visitor at ${new Date().toISOString()}\n`;
        fs.appendFile(LOG_FILE, entry, (err) => {
            if (err) {
                sendText(res, 'Failed to write to visitors.log', 500);
                return;
            }
            sendText(res, 'Visitor entry added.');
        });
    }
    function handleSaveLog(req, res) {
        fs.readFile(LOG_FILE, 'utf8', (err, data) => {
            if (err) {
                if (err.code === 'ENOENT') {
                    sendText(res, '');
                    return;
                }
                sendText(res, 'Failed to read visitors.log', 500);
                return;
            }
            sendText(res, data);
        });
    }
    function handleBackup(req, res) {
        fs.copyFile(LOG_FILE, BACKUP_FILE, (err) => {
            if (err) {
                if (err.code === 'ENOENT') {
                    fs.writeFile(BACKUP_FILE, '', (writeErr) => {
                        if (writeErr) {
                            sendText(res, 'Failed to create backup.log', 500);
                            return;
                        }
                        sendText(res, 'Backup created (empty visitors.log).');
                    });
                    return;
                }
                sendText(res, 'Failed to backup visitors.log', 500);
                return;
            }
            sendText(res, 'Backup complete.');
        });
    }
    function handleClearLog(req, res) {
        fs.truncate(LOG_FILE, 0, (err) => {
            if (err) {
                sendText(res, 'Failed to clear visitors.log', 500);
                return;
            }
            sendText(res, 'visitors.log cleared.');
        });
    }
    function handleServerInfo(req, res) {
        const info = {
            hostname: os.hostname(),
            platform: os.platform(),
            arch: os.arch(),
            cpus: os.cpus().length,
            totalMemory: os.totalmem(),
            freeMemory: os.freemem(),
            uptimeSeconds: os.uptime(),
            nodeVersion: process.version,
            currentTime: new Date().toISOString(),
        };
        sendJson(res, info);
    }
    const server = http.createServer((req, res) => {

        const url = new URL(req.url, `http://${req.headers.host}`);
        const pathname = url.pathname;
        if (req.method === 'GET' && pathname === '/updateUser') {
            handleUpdateUser(req, res);
            return;
        }
        if (req.method === 'GET' && pathname === '/saveLog') {
            handleSaveLog(req, res);
            return;
        }
        if (req.method === 'POST' && pathname === '/backup') {
            handleBackup(req, res);
            return;
        }
        if (req.method === 'GET' && pathname === '/clearLog') {
            handleClearLog(req, res);
            return;
        }
        if (req.method === 'GET' && pathname === '/serverInfo') {
            handleServerInfo(req, res);
            return;
        }
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Route not found');
    });
    ensureLogFileExists();
    server.listen(PORT, () => {
        console.log(`Server listening on http://localhost:${PORT}`);
    });