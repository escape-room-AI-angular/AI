import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { roomsData } from './rooms-data.js';

const PORT = process.env.PORT || 3000;
const app = express();
app.use(cors());
app.use(express.json());

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
});
const User = mongoose.model('User', userSchema);

const roomSchema = new mongoose.Schema({
  order: { type: Number, required: true },
  name: { type: String, required: true },
  hints: [String],
  notes: [String],
  puzzles: { type: String, required: true },
  puzzleType: { type: String, required: true },
});
const Room = mongoose.model('Room', roomSchema, 'gameRooms');

// הגדרות המשחק: מסמך אחד, והזמן בו הוא בשניות
const DEFAULT_TIME = 2400;
const settingsSchema = new mongoose.Schema({
  totalTime: { type: Number, required: true },
});
const Settings = mongoose.model('Settings', settingsSchema, 'gameSettings');

// בודק שם וסיסמה, ומחזיר true רק אם זה מנהל
async function isAdmin(username, password) {
  if (!username || !password) {
    return false;
  }
  const admins = await User.find({ username: username.trim(), isAdmin: true });
  for (const admin of admins) {
    if (await bcrypt.compare(password, admin.password)) {
      return true;
    }
  }
  return false;
}

mongoose.connect(process.env.URL_DB_CONECT)
  .then(async () => {
    console.log('Connected to MongoDB');
    // הסרת האינדקס הישן הייחודי על username (אם קיים)
    try {
      await User.collection.dropIndex('username_1');
      console.log('Dropped old username unique index');
    } catch (e) {
      // האינדקס לא קיים - אין בעיה
    }
    // בהפעלה הראשונה מכניסים את החדרים לדאטאבייס
    if (await Room.countDocuments() === 0) {
      await Room.insertMany(roomsData);
      console.log('Rooms added to the database');
    }
  })
  .catch(err => console.error('MongoDB connection error:', err));

// רשימת המשתמשים - רק למנהל. השרת בודק את השם והסיסמה בכל בקשה
app.post('/api/admin/users', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!await isAdmin(username, password)) {
      return res.status(403).json({ message: 'אין הרשאה' });
    }
    const users = await User.find({}, { username: 1, email: 1, isAdmin: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'שגיאת שרת' });
  }
});

// שינוי זמן המשחק - רק למנהל
app.post('/api/admin/time', async (req, res) => {
  try {
    const { username, password, totalTime } = req.body;
    if (!await isAdmin(username, password)) {
      return res.status(403).json({ message: 'אין הרשאה' });
    }
    if (!Number.isInteger(totalTime) || totalTime < 10 || totalTime > 7200) {
      return res.status(400).json({ message: 'הזמן חייב להיות בין 10 ל-7200 שניות' });
    }
    await Settings.findOneAndUpdate({}, { totalTime }, { upsert: true });
    res.json({ totalTime });
  } catch (err) {
    res.status(500).json({ message: 'שגיאת שרת' });
  }
});

// זמן המשחק ומספר החדרים - לעמוד הבית ולמשחק
app.get('/api/settings', async (req, res) => {
  const settings = await Settings.findOne();
  const roomsCount = await Room.countDocuments();
  res.json({ totalTime: settings?.totalTime ?? DEFAULT_TIME, roomsCount });
});

app.get('/api/rooms', async (req, res) => {
  const rooms = await Room.find().sort({ order: 1 });
  res.json(rooms);
});

app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'חסרים פרטים' });
    }

    const normEmail = email.trim().toLowerCase();

    // אימייל קיים
    if (await User.findOne({ email: normEmail })) {
      return res.status(409).json({ success: false, message: 'האימייל כבר רשום' });
    }

    // סיסמה קיימת: הסיסמאות שמורות מוצפנות, ולכן משווים לכל אחת בנפרד
    const users = await User.find({}, { password: 1 });
    const matches = await Promise.all(users.map(u => bcrypt.compare(password, u.password)));
    if (matches.includes(true)) {
      return res.status(409).json({ success: false, message: 'הסיסמה כבר בשימוש, בחרו סיסמה אחרת' });
    }

    const hashed = await bcrypt.hash(password, 10);
    await User.create({ username: username.trim(), email: normEmail, password: hashed });
    res.status(201).json({ success: true });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'האימייל כבר רשום' });
    }
    res.status(500).json({ success: false, message: 'שגיאת שרת' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.json({ success: false });
    }
    // יכולים להיות כמה משתמשים עם אותו שם; הסיסמה ייחודית ולכן לכל היותר אחד יתאים
    const users = await User.find({ username: username.trim() });
    for (const u of users) {
      if (await bcrypt.compare(password, u.password)) {
        return res.json({ success: true, isAdmin: u.isAdmin });
      }
    }
    res.json({ success: false });
  } catch (err) {
    res.status(500).json({ success: false, message: 'שגיאת שרת' });
  }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));