const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const cron = require('node-cron');
const moment = require('moment');
const connectDB = require('./config/db');
const positionRoutes = require('./routes/positions');
const candidateRoutes = require('./routes/candidates');
const interviewRoutes = require('./routes/interviews');
const dashboardRoutes = require('./routes/dashboard');
const talentPoolRoutes = require('./routes/talentPool');
const TalentPool = require('./models/TalentPool');

dotenv.config();
connectDB();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/positions', positionRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/talent-pool', talentPoolRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: '服务器内部错误', error: err.message });
});

cron.schedule('0 0 8 * * *', async () => {
  try {
    console.log('[定时任务] 开始扫描超过6个月未联系的人才...');
    const sixMonthsAgo = moment().subtract(6, 'months').toDate();
    const result = await TalentPool.updateMany(
      {
        status: '未联系',
        $or: [
          { lastContactAt: { $lte: sixMonthsAgo } },
          {
            lastContactAt: { $exists: false },
            addedAt: { $lte: sixMonthsAgo }
          },
          {
            lastContactAt: null,
            addedAt: { $lte: sixMonthsAgo }
          }
        ]
      },
      { $set: { reminderSent: true } }
    );
    console.log(`[定时任务] 已标记 ${result.modifiedCount} 条人才库记录为待提醒`);
  } catch (err) {
    console.error('[定时任务] 扫描失败:', err.message);
  }
}, {
  scheduled: true,
  timezone: 'Asia/Shanghai'
});

app.listen(PORT, () => {
  console.log(`招聘管理系统后端服务已启动，端口: ${PORT}`);
});

module.exports = app;
