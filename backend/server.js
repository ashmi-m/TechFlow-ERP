require('dotenv').config();

const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const cloudinary = require('./config/cloudinary');
const authRoutes = require('./routes/authRoutes');
const googleAuthRoutes = require('./routes/googleAuthRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const departmentRoutes = require("./routes/departmentRoutes");
const projectRoutes = require('./routes/projectRoutes');
const meetingRoutes = require('./routes/meetingRoutes');
const taskRoutes = require('./routes/taskRoutes');
const taskCollaborationRoutes = require('./routes/taskCollaborationRoutes');
const activityRoutes = require("./routes/activityRoutes");
const notificationRoutes = require('./routes/notificationRoutes');
const attendanceRoutes = require("./routes/attendanceRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const leaveBalanceRoutes = require("./routes/leaveBalanceRoutes");
const projectManagerRoutes = require('./routes/projectManagerRoutes');
const projectManagerSettingsRoutes = require('./routes/projectManagerSettingsRoutes');
const { protect, authorize } = require('./middleware/authMiddleware');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
res.send('TechFlow ERP Backend is running!');
});

app.get('/api/health', (req, res) => {
res.json({
success: true,
message: 'TechFlow ERP backend is working',
});
});


app.get('/api/db-status', (req, res) => {
res.json({
success: true,
database:
mongoose.connection.readyState === 1
? 'MongoDB Atlas connected'
: 'MongoDB not connected',
});
});


app.use('/api/auth', authRoutes);
app.use('/api/auth/google', googleAuthRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);

app.use('/api/projects', protect, projectRoutes);
app.use('/api/meetings', protect, meetingRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/task-collaboration', taskCollaborationRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/attendance', protect, attendanceRoutes);
app.use('/api/leaves', protect, leaveRoutes);
app.use('/api/leave-balances', protect, leaveBalanceRoutes);
app.use('/api/project-managers', projectManagerRoutes);
app.use('/api/project-manager/settings', projectManagerSettingsRoutes);
app.get('/api/tasks-debug', (req, res) => {
  res.json({ message: "Server route is working" });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
try {
await mongoose.connect(process.env.MONGODB_URI);

console.log('MongoDB Atlas connected successfully!');

app.listen(PORT, () => {
  console.log(`TechFlow ERP server running on port ${PORT}`);
});


} catch (error) {
console.error('MongoDB connection failed:', error.message);
process.exit(1);
}
}

startServer();
