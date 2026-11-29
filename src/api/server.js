require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../configs/.env') });
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// 防止未捕获异常导致进程退出
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT]', err.message);
});
process.on('unhandledRejection', (err) => {
  console.error('[UNHANDLED REJECTION]', err);
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const renderTimeout = 300_000;
app.use(['/api/workflow/render', '/api/workflow/export'], (req, res, next) => {
  req.setTimeout(renderTimeout);
  res.setTimeout(renderTimeout);
  next();
});

// Routes
app.use('/api', require('./routes'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

const server = app.listen(PORT, () => {
  console.log(`PPT Agent backend running on port ${PORT}`);
});
server.timeout = renderTimeout;
