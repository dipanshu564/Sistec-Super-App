import express from 'express';
import path from 'path';
import mongoose from 'mongoose';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

// --- CONFIGURATION ---
const app = express();
const PORT = 3000;

app.use(express.json());

// --- DATABASE Fallback Mechanism ---
let MONGODB_URI = process.env.MONGODB_URI || '';

// If MONGODB_URI is not set in environment, robustly try to scan local config files
if (!MONGODB_URI) {
  const possibleFiles = ['.env', '.env.example'];
  for (const file of possibleFiles) {
    const fullPath = path.join(process.cwd(), file);
    if (fs.existsSync(fullPath)) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const match = content.match(/MONGODB_URI\s*=\s*([^\s#]+)/);
        if (match && match[1]) {
          MONGODB_URI = match[1].trim();
          break;
        }
        // Fallback: match any raw connection URL in the file
        const rawMatch = content.match(/(mongodb(?:\+srv)?:\/\/[^\s]+)/);
        if (rawMatch && rawMatch[1]) {
          MONGODB_URI = rawMatch[1].trim();
          break;
        }
      } catch (e) {
        console.error('Error parsing file environment fallback:', e);
      }
    }
  }
}

let mongoConnected = false;

// Native Mongoose Models
let UserModel: any;
let NoteModel: any;
let AttendanceModel: any;
let MarketplaceModel: any;
let LostFoundModel: any;
let PlacementModel: any;
let QuizModel: any;
let LibraryBookModel: any;
let FeeModel: any;
let ComplaintModel: any;
let ChatMessageModel: any;

function initModels() {
  const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'student' },
    department: { type: String, required: true },
    student_id: String,
    phone: String,
    avatar_url: String,
    face_data: String,
  }, { timestamps: true });

  const NoteSchema = new mongoose.Schema({
    title: { type: String, required: true },
    subject: { type: String, required: true },
    department: { type: String, required: true },
    file_url: String,
    uploaded_by: { type: String, required: true },
  }, { timestamps: true });

  const AttendanceSchema = new mongoose.Schema({
    student_id: { type: String, required: true },
    student_name: { type: String, required: true },
    subject: { type: String, required: true },
    department: { type: String, required: true },
    date: { type: String, required: true },
    status: { type: String, required: true },
    location: {
      lat: Number,
      lng: Number,
    },
    face_verified: { type: Boolean, default: false },
  }, { timestamps: true });

  const MarketplaceSchema = new mongoose.Schema({
    item_name: { type: String, required: true },
    description: String,
    price: { type: Number, required: true },
    seller_id: { type: String, required: true },
    seller_name: { type: String, required: true },
    image_url: String,
    contact: { type: String, required: true },
  }, { timestamps: true });

  const LostFoundSchema = new mongoose.Schema({
    item_name: { type: String, required: true },
    description: String,
    location: { type: String, required: true },
    status: { type: String, enum: ['lost', 'found'], default: 'lost' },
    contact: { type: String, required: true },
    image_url: String,
  }, { timestamps: true });

  const PlacementSchema = new mongoose.Schema({
    company: { type: String, required: true },
    role: { type: String, required: true },
    package: { type: String, required: true },
    eligibility: { type: String, required: true },
    deadline: { type: String, required: true },
    link: { type: String, required: true },
  }, { timestamps: true });

  const QuizSchema = new mongoose.Schema({
    title: { type: String, required: true },
    subject: { type: String, required: true },
    department: { type: String, required: true },
    deadline: { type: String, required: true },
    questions: { type: Array, default: [] },
    submissions: { type: Array, default: [] },
  }, { timestamps: true });

  const LibraryBookSchema = new mongoose.Schema({
    title: { type: String, required: true },
    author: { type: String, required: true },
    category: { type: String, required: true },
    isbn: String,
    total_copies: { type: Number, default: 3 },
    available_copies: { type: Number, default: 3 },
    issues: { type: Array, default: [] }
  }, { timestamps: true });

  const FeeSchema = new mongoose.Schema({
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    dueDate: { type: String, required: true },
    desc: String,
    payments: { type: Array, default: [] }
  }, { timestamps: true });

  const ComplaintSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    anonymous: { type: Boolean, default: false },
    filed_by: String,
    department: String,
    status: { type: String, default: 'pending' },
    answer: String
  }, { timestamps: true });

  const ChatMessageSchema = new mongoose.Schema({
    sender_id: { type: String, required: true },
    sender_name: { type: String, required: true },
    sender_role: { type: String, required: true },
    message: { type: String, required: true },
    department: { type: String, required: true }
  }, { timestamps: true });

  UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
  NoteModel = mongoose.models.Note || mongoose.model('Note', NoteSchema);
  AttendanceModel = mongoose.models.Attendance || mongoose.model('Attendance', AttendanceSchema);
  MarketplaceModel = mongoose.models.Marketplace || mongoose.model('Marketplace', MarketplaceSchema);
  LostFoundModel = mongoose.models.LostFound || mongoose.model('LostFound', LostFoundSchema);
  PlacementModel = mongoose.models.Placement || mongoose.model('Placement', PlacementSchema);
  QuizModel = mongoose.models.Quiz || mongoose.model('Quiz', QuizSchema);
  LibraryBookModel = mongoose.models.LibraryBook || mongoose.model('LibraryBook', LibraryBookSchema);
  FeeModel = mongoose.models.Fee || mongoose.model('Fee', FeeSchema);
  ComplaintModel = mongoose.models.Complaint || mongoose.model('Complaint', ComplaintSchema);
  ChatMessageModel = mongoose.models.ChatMessage || mongoose.model('ChatMessage', ChatMessageSchema);
}

async function connectDatabase() {
  const isPlaceholder = !MONGODB_URI || 
                        MONGODB_URI.includes('<username>') || 
                        MONGODB_URI.includes('<password>') || 
                        MONGODB_URI.includes('abcde.mongodb.net');

  if (isPlaceholder) {
    console.warn('⚠️ MONGODB_URI is not fully configured or contains placeholder values. Using the fully featured, clean local in-memory database fallback.');
    mongoConnected = false;
    initInMemoryDb();
    return;
  }

  try {
    console.log('🔌 Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 2500, // Faster failure timeout to keep startup super responsive
    });
    mongoConnected = true;
    initModels();
    console.log('✅ Connected to MongoDB Atlas successfully.');
  } catch (error: any) {
    console.warn(`📝 MongoDB fallback activated (Connection failure: ${error?.message || error})`);
    console.warn('💡 Tip: If you are using MongoDB Atlas, make sure you have allowed access from anywhere (0.0.0.0/0 IP whitelist rule) since our container sandbox runs on dynamic IPs.');
    mongoConnected = false;
    initInMemoryDb();
  }
}

// Memory database storage state
const memoryDb: {
  users: any[];
  notes: any[];
  attendance: any[];
  marketplace: any[];
  lostFound: any[];
  placements: any[];
  quizzes: any[];
  books: any[];
  fees: any[];
  complaints: any[];
  chatMessages: any[];
} = {
  users: [],
  notes: [],
  attendance: [],
  marketplace: [],
  lostFound: [],
  placements: [],
  quizzes: [],
  books: [],
  fees: [],
  complaints: [],
  chatMessages: []
};

// Seeding standard defaults to memory DB if database starts in offline-first mode
function initInMemoryDb() {
  memoryDb.users = [
    {
      _id: 'mock-student-id-1',
      name: 'Aditya Sen',
      email: 'student@sistec.ac.in',
      password: 'password', // in-memory raw for ease
      role: 'student',
      department: 'Computer Science',
      student_id: 'SISTEC-CS-2024-001',
      phone: '9876543210'
    },
    {
      _id: 'mock-teacher-id-1',
      name: 'Dr. Rajesh Sharma',
      email: 'teacher@sistec.ac.in',
      password: 'password',
      role: 'teacher',
      department: 'Computer Science',
      phone: '9876543211'
    },
    {
      _id: 'mock-hod-1',
      name: 'Dr. Rajesh Kumar',
      email: 'rajesh.kumar@sistec.ac.in',
      password: 'password',
      role: 'hod',
      department: 'Computer Science',
      phone: '9826011111'
    },
    {
      _id: 'mock-hod-2',
      name: 'Prof. Sunita Sharma',
      email: 'sunita.sharma@sistec.ac.in',
      password: 'password',
      role: 'hod',
      department: 'Cyber Security',
      phone: '9826022222'
    }
  ];

  memoryDb.notes = [
    { _id: 'note-1', title: 'Data Structures Unit 1', subject: 'DSA', department: 'Computer Science', file_url: '#', uploaded_by: 'Dr. Rajesh Sharma', createdAt: new Date() },
    { _id: 'note-2', title: 'Thermodynamics Basics', subject: 'ME-201', department: 'Mechanical Engineering', file_url: '#', uploaded_by: 'Prof. Verma', createdAt: new Date() },
    { _id: 'note-3', title: 'Cyber Security Ethics', subject: 'CS-503', department: 'Cyber Security', file_url: '#', uploaded_by: 'Mr. Gupta', createdAt: new Date() },
  ];

  memoryDb.placements = [
    { _id: 'p-1', company: 'TCS Digital', role: 'Systems Engineer', package: '7.0 LPA', eligibility: 'CGPA > 7.0 (CS/IT)', deadline: '2026-06-15', link: 'https://careers.tcs.com' },
    { _id: 'p-2', company: 'Amazon', role: 'Software Dev Inten', package: '45.0 LPA', eligibility: 'Open to All', deadline: '2026-06-20', link: 'https://amazon.jobs' },
  ];

  memoryDb.lostFound = [
    { _id: 'lf-1', item_name: 'Key bunch', description: 'Found keys near playground with a blue tag.', location: 'Grounds', status: 'found', contact: 'Student Room 3' },
  ];

  memoryDb.marketplace = [
    { _id: 'm-1', item_name: 'Lab Coat L Size', description: 'Gently used white lab coat, clean condition.', price: 150, seller_id: 'mock-student-id-1', seller_name: 'Aditya Sen', contact: '9876543210' },
  ];

  memoryDb.quizzes = [
    {
      _id: 'quiz-1',
      title: 'Data Structures MCQ Challenge',
      subject: 'DSA-302',
      department: 'Computer Science',
      deadline: '2026-06-14',
      questions: [
        { q: 'Which data structure works on LIFO principle (Last In First Out)?', a: 'Stack', options: ['Queue', 'Stack', 'Linked List', 'Binary Tree'] },
        { q: 'What is the worst-case time complexity of standard QuickSort?', a: 'O(N^2)', options: ['O(N log N)', 'O(N)', 'O(N^2)', 'O(1)'] },
        { q: 'Which node in a BST represents the minimum element?', a: 'Leftmost node', options: ['Root node', 'Rightmost node', 'Leftmost node', 'Any leaf node'] }
      ],
      submissions: []
    },
    {
      _id: 'quiz-2',
      title: 'Database Management Systems Quiz 1',
      subject: 'DBMS-305',
      department: 'Computer Science',
      deadline: '2026-06-18',
      questions: [
        { q: 'What does SQL stand for?', a: 'Structured Query Language', options: ['Structured Query Language', 'Simple Queue Link', 'System Query Logic', 'None of the above'] },
        { q: 'Which normal form deals with multi-valued dependency?', a: '4NF', options: ['1NF', '2NF', '3NF', '4NF'] }
      ],
      submissions: []
    }
  ];

  memoryDb.books = [
    { _id: 'b-1', title: 'Introduction to Algorithms (CLRS)', author: 'Cormen, Leiserson, Rivest', category: 'Computer Science', isbn: '978-0262033848', total_copies: 5, available_copies: 4, issues: [] },
    { _id: 'b-2', title: 'Operating System Concepts', author: 'Silberschatz, Galvin', category: 'Computer Science', isbn: '978-1118063330', total_copies: 4, available_copies: 3, issues: [] },
    { _id: 'b-3', title: 'Fluid Mechanics Solid Principles', author: 'Dr. RK Bansal', category: 'Mechanical Engineering', isbn: '978-8131808153', total_copies: 3, available_copies: 3, issues: [] }
  ];

  memoryDb.fees = [
    { _id: 'f-1', title: 'Semester 5 Tuition Fee', amount: 45000, dueDate: '2026-07-01', desc: 'SISTec academic program session 2026.', payments: [] },
    { _id: 'f-2', title: 'Campus Transport Services Fee', amount: 12000, dueDate: '2026-06-30', desc: 'SISTec bus commuting utility service annual/half-annual dues.', payments: [] },
    { _id: 'f-3', title: 'RGPV Main Exam Registration', amount: 2500, dueDate: '2026-06-25', desc: 'RGPV university term registration fee.', payments: [] }
  ];

  memoryDb.complaints = [
    { _id: 'c-1', title: 'Corridor AC Maintenance', description: 'The AC unit on the second floor block B is leaking water and not cooling.', category: 'Infrastructure', anonymous: false, filed_by: 'Aditya Sen', department: 'Computer Science', status: 'pending', answer: '', createdAt: new Date() },
    { _id: 'c-2', title: 'Hostel Wi-Fi Signal Loss', description: 'The Wi-Fi signal strength drops frequently after 8:00 PM on Room 310.', category: 'IT Support', anonymous: true, filed_by: 'Anonymous Student', department: 'Computer Science', status: 'under_review', answer: '', createdAt: new Date() }
  ];

  memoryDb.chatMessages = [
    { _id: 'ch-1', sender_id: 'mock-teacher-id-1', sender_name: 'Dr. Rajesh Sharma', sender_role: 'teacher', message: 'Hello students! Welcome to our new department portal. Make sure you complete the DSA quiz which is due on June 14th.', department: 'Computer Science', createdAt: new Date(Date.now() - 3600000) },
    { _id: 'ch-2', sender_id: 'mock-student-id-1', sender_name: 'Aditya Sen', sender_role: 'student', message: 'Thanks sir! The interface layout looks incredibly clean.', department: 'Computer Science', createdAt: new Date(Date.now() - 1800000) }
  ];

  console.log('🌱 Seeded fallback and demo user credentials successfully!');
}

connectDatabase();

// --- AUTH MIDDLEWARE ---
// Statelessly gets authenticated user based on custom headers
const getAuthUser = async (req: express.Request) => {
  const userId = req.headers['authorization'];
  if (!userId) return null;

  if (mongoConnected && UserModel) {
    try {
      return await UserModel.findById(userId);
    } catch {
      return null;
    }
  } else {
    return memoryDb.users.find(u => u._id === userId) || null;
  }
};

// --- API ENDPOINTS ---

// AUTH REGISTER
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role, department, student_id, phone } = req.body;

  if (!name || !email || !password || !department) {
    return res.status(400).json({ error: 'Missing required parameters (name, email, password, department).' });
  }

  try {
    if (mongoConnected && UserModel) {
      const existing = await UserModel.findOne({ email });
      if (existing) {
        return res.status(400).json({ error: 'Email already registered with another account.' });
      }

      const assignedRole = role || 'student';
      const assignedDept = assignedRole.toLowerCase() === 'admin' ? 'All Departments' : department;

      const user = new UserModel({ name, email, password, role: assignedRole, department: assignedDept, student_id, phone });
      await user.save();

      return res.json({
        user: { id: user._id, email: user.email },
        profile: { id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, student_id: user.student_id, phone: user.phone },
        message: 'Account registered successfully!'
      });
    } else {
      const existing = memoryDb.users.find(u => u.email === email);
      if (existing) {
        return res.status(400).json({ error: 'Email already registered with another account.' });
      }

      const assignedRole = role || 'student';
      const assignedDept = assignedRole.toLowerCase() === 'admin' ? 'All Departments' : department;

      const newId = 'mem-' + Math.random().toString(36).substr(2, 9);
      const newUser = {
        _id: newId,
        name,
        email,
        password,
        role: assignedRole,
        department: assignedDept,
        student_id,
        phone,
      };

      memoryDb.users.push(newUser);

      return res.json({
        user: { id: newId, email: newUser.email },
        profile: { id: newId, name: newUser.name, email: newUser.email, role: newUser.role, department: newUser.department, student_id: newUser.student_id, phone: newUser.phone },
        message: 'Mock account registered successfully!'
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// AUTH LOGIN
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    if (mongoConnected && UserModel) {
      const user = await UserModel.findOne({ email, password });
      if (!user) {
        return res.status(401).json({ error: 'Invalid login credentials. Double-check your details.' });
      }

      const isUserAdmin = user.role?.toLowerCase() === 'admin';
      const userDept = isUserAdmin ? 'All Departments' : user.department;

      return res.json({
        user: { id: user._id, email: user.email },
        profile: { id: user._id, name: user.name, email: user.email, role: user.role, department: userDept, student_id: user.student_id, phone: user.phone, avatar_url: user.avatar_url, face_data: user.face_data }
      });
    } else {
      const user = memoryDb.users.find(u => u.email === email && u.password === password);
      if (!user) {
        return res.status(401).json({ error: 'Invalid mock login credentials. Use student@sistec.ac.in & password' });
      }

      const isUserAdmin = user.role?.toLowerCase() === 'admin';
      const userDept = isUserAdmin ? 'All Departments' : user.department;

      return res.json({
        user: { id: user._id, email: user.email },
        profile: { id: user._id, name: user.name, email: user.email, role: user.role, department: userDept, student_id: user.student_id, phone: user.phone, avatar_url: user.avatar_url, face_data: user.face_data }
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET PROFILE INFO OF CURRENTLY AUTHENTICATED USER
app.get('/api/auth/profile', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized access.' });
  }

  const isUserAdmin = user.role?.toLowerCase() === 'admin';
  const userDept = isUserAdmin ? 'All Departments' : user.department;

  return res.json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: userDept,
    student_id: user.student_id,
    phone: user.phone,
    avatar_url: user.avatar_url,
    face_data: user.face_data
  });
});

// UPDATE PROFILE INFO OF CURRENTLY AUTHENTICATED USER (Support profile photo updates, role-wise)
app.post('/api/auth/profile/update', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized access.' });
  }

  try {
    const { avatar_url, phone } = req.body;

    if (mongoConnected && UserModel) {
      if (avatar_url !== undefined) user.avatar_url = avatar_url;
      if (phone !== undefined) user.phone = phone;
      await user.save();
    } else {
      const memUser = memoryDb.users.find(u => u._id === user._id);
      if (memUser) {
        if (avatar_url !== undefined) memUser.avatar_url = avatar_url;
        if (phone !== undefined) memUser.phone = phone;
      }
    }

    return res.json({ success: true, avatar_url, phone });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN / HOD MANAGEMENT ENDPOINTS ---

// Fetch HODs (Admin privilege only)
app.get('/api/admin/hods', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || (user.role?.toLowerCase() !== 'admin' && user.role?.toLowerCase() !== 'hod')) {
    return res.status(403).json({ error: 'Forbidden: Admin access only.' });
  }

  try {
    if (mongoConnected && UserModel) {
      const hods = await UserModel.find({ role: 'hod' });
      return res.json(hods);
    } else {
      const hods = memoryDb.users.filter(u => u.role === 'hod');
      return res.json(hods);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Add HOD (Admin privilege only)
app.post('/api/admin/hods', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role?.toLowerCase() !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin access only.' });
  }

  const { name, email, password, department, phone } = req.body;
  if (!name || !email || !password || !department) {
    return res.status(400).json({ error: 'Missing required HOD fields (name, email, password, department).' });
  }

  try {
    if (mongoConnected && UserModel) {
      const existing = await UserModel.findOne({ email });
      if (existing) {
        return res.status(400).json({ error: 'Email is already registered.' });
      }

      const newHod = new UserModel({
        name,
        email,
        password,
        role: 'hod',
        department,
        phone: phone || ''
      });
      await newHod.save();
      return res.json(newHod);
    } else {
      const existing = memoryDb.users.find(u => u.email === email);
      if (existing) {
        return res.status(400).json({ error: 'Email is already registered.' });
      }

      const newId = 'mem-hod-' + Math.random().toString(36).substr(2, 9);
      const newHod = {
        _id: newId,
        name,
        email,
        password,
        role: 'hod',
        department,
        phone: phone || ''
      };
      memoryDb.users.push(newHod);
      return res.json(newHod);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete HOD (Admin privilege only)
app.delete('/api/admin/hods/:id', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role?.toLowerCase() !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin access only.' });
  }

  const { id } = req.params;
  try {
    if (mongoConnected && UserModel) {
      const deleted = await UserModel.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ error: 'HOD profile not found.' });
      }
      return res.json({ success: true, message: 'HOD unassigned successfully.' });
    } else {
      const index = memoryDb.users.findIndex(u => u._id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'HOD profile not found.' });
      }
      memoryDb.users.splice(index, 1);
      return res.json({ success: true, message: 'HOD unassigned successfully.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin-specific chatbot assistance
app.post('/api/gemini/admin-chatbot', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Prompt is required.' });

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("API-KEY_MISSING");
    }

    const sysInstruct = `You are "SISTec Admin Assistant", an intelligent administrative AI assistant for the Sagar Institute of Science and Technology (SISTec) Super Application.
Your scope: Answer queries related strictly to administrator duties, managing HOD credentials/permissions, assigning/revoking HOD role department-wise, college regulatory guidelines, course approvals, and staff attendance structure.
Keep answers professional, precise, structured, and helpful. Use clean markdown formatting.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction: sysInstruct
      }
    });
    return res.json({ text: response.text });

  } catch (err: any) {
    let fallbackText = '';
    const query = message.toLowerCase();
    
    if (query.includes('hod') && (query.includes('add') || query.includes('create') || query.includes('new'))) {
      fallbackText = `💡 **SISTec Admin Assistant (Simulated AI)**  
To assign a **new Head of Department (HOD)**:
1. Select the **Add New HOD** action in the HOD Control dashboard.
2. Enter their name, official campus email, secure passcode, and contact phone number.
3. Select their respective department (e.g. Computer Science, Cyber Security, etc.) to provision credentials.`;
    } else if (query.includes('hod') && (query.includes('remove') || query.includes('revoke') || query.includes('delete'))) {
      fallbackText = `💡 **SISTec Admin Assistant (Simulated AI)**  
To **revoke an HOD role**:
1. Scan the respective department card inside your Admin Panel.
2. Click the **Remove HOD** garbage/trash button next to the desired profile.
3. Once confirmed, the system instantly revokes the credentials and deletes the user's role assignment.`;
    } else if (query.includes('department') || query.includes('wise')) {
      fallbackText = `💡 **SISTec Admin Assistant (Simulated AI)**  
Institutional profiles at SISTec are strictly segmented. Each academic department holds exactly **one active Head of Department (HOD)** to regulate and approve study assets and register daily campus lectures.`;
    } else {
      fallbackText = `💡 **SISTec Admin Assistant (Simulated AI)**  
Welcome to the SISTec Administrative Assistant Panel! 
I can help with query resolutions regarding:
- Setting up or revoking department-wise HOD profiles.
- HOD permissions and credentials matrix.
- Academic regulations and faculty compliance.
*(Note: To activate true live Gemini thinking, ensure your 'GEMINI_API_KEY' is configured).*`;
    }
    
    return res.json({ text: fallbackText });
  }
});

// STUDY NOTES
app.get('/api/notes', async (req, res) => {
  try {
    if (mongoConnected && NoteModel) {
      const notes = await NoteModel.find().sort({ createdAt: -1 });
      return res.json(notes);
    } else {
      return res.json(memoryDb.notes);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notes', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { title, subject, department, file_url } = req.body;
  if (!title || !subject || !department) {
    return res.status(400).json({ error: 'Missing notes information.' });
  }

  try {
    if (mongoConnected && NoteModel) {
      const note = new NoteModel({
        title,
        subject,
        department,
        file_url: file_url || '#',
        uploaded_by: user.name,
      });
      await note.save();
      return res.json(note);
    } else {
      const newNote = {
        _id: 'n-' + Math.random().toString(36).substr(2, 9),
        title,
        subject,
        department,
        file_url: file_url || '#',
        uploaded_by: user.name,
        createdAt: new Date(),
      };
      memoryDb.notes.unshift(newNote);
      return res.json(newNote);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/notes/:id', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role === 'student') return res.status(403).json({ error: 'Permission denied' });

  const { id } = req.params;
  try {
    if (mongoConnected && NoteModel) {
      await NoteModel.findByIdAndDelete(id);
      return res.json({ success: true, message: 'Note deleted successfully.' });
    } else {
      memoryDb.notes = memoryDb.notes.filter((n: any) => n._id !== id);
      return res.json({ success: true, message: 'Note deleted successfully.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PLACEMENTS
app.get('/api/placements', async (req, res) => {
  try {
    if (mongoConnected && PlacementModel) {
      const placements = await PlacementModel.find().sort({ createdAt: -1 });
      return res.json(placements);
    } else {
      return res.json(memoryDb.placements);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/placements', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role === 'student') return res.status(403).json({ error: 'Only teachers and placement cells can submit.' });

  const { company, role, package: salary, eligibility, deadline, link } = req.body;

  try {
    if (mongoConnected && PlacementModel) {
      const entry = new PlacementModel({ company, role, package: salary, eligibility, deadline, link });
      await entry.save();
      return res.json(entry);
    } else {
      const entry = {
        _id: 'pl-' + Math.random().toString(36).substr(2, 9),
        company, role, package: salary, eligibility, deadline, link,
        createdAt: new Date()
      };
      memoryDb.placements.unshift(entry);
      return res.json(entry);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// MARKETPLACE ITEMS
app.get('/api/marketplace', async (req, res) => {
  try {
    if (mongoConnected && MarketplaceModel) {
      const items = await MarketplaceModel.find().sort({ createdAt: -1 });
      return res.json(items);
    } else {
      return res.json(memoryDb.marketplace);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/marketplace', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  const { item_name, description, price, contact, image_url } = req.body;

  try {
    if (mongoConnected && MarketplaceModel) {
      const item = new MarketplaceModel({
        item_name,
        description,
        price,
        contact,
        image_url,
        seller_id: user._id,
        seller_name: user.name,
      });
      await item.save();
      return res.json(item);
    } else {
      const item = {
        _id: 'm-' + Math.random().toString(36).substr(2, 9),
        item_name,
        description,
        price,
        contact,
        image_url,
        seller_id: user._id,
        seller_name: user.name,
        createdAt: new Date()
      };
      memoryDb.marketplace.unshift(item);
      return res.json(item);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// LOST & FOUND
app.get('/api/lostfound', async (req, res) => {
  try {
    if (mongoConnected && LostFoundModel) {
      const items = await LostFoundModel.find().sort({ createdAt: -1 });
      return res.json(items);
    } else {
      return res.json(memoryDb.lostFound);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/lostfound', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  const { item_name, description, location, status, contact, image_url } = req.body;

  try {
    if (mongoConnected && LostFoundModel) {
      const item = new LostFoundModel({ item_name, description, location, status, contact, image_url });
      await item.save();
      return res.json(item);
    } else {
      const item = {
        _id: 'lf-' + Math.random().toString(36).substr(2, 9),
        item_name, description, location, status, contact, image_url,
        createdAt: new Date()
      };
      memoryDb.lostFound.unshift(item);
      return res.json(item);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ATTENDANCE LOGS
app.get('/api/attendance', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  try {
    if (mongoConnected && AttendanceModel) {
      let filter = {};
      if (user.role === 'student') {
        filter = { student_id: user._id };
      }
      const logs = await AttendanceModel.find(filter).sort({ createdAt: -1 });
      return res.json(logs);
    } else {
      let logs = [...memoryDb.attendance];
      if (user.role === 'student') {
        logs = logs.filter(l => l.student_id === user._id);
      }
      return res.json(logs);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendance', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  const { subject, department, date, status, location, face_verified, student_id, student_name } = req.body;

  try {
    if (mongoConnected && AttendanceModel) {
      const log = new AttendanceModel({
        student_id: user.role !== 'student' && student_id ? student_id : user._id,
        student_name: user.role !== 'student' && student_name ? student_name : user.name,
        subject,
        department,
        date: date || new Date().toISOString().split('T')[0],
        status: status || 'present',
        location,
        face_verified: face_verified || false,
      });
      await log.save();
      return res.json(log);
    } else {
      const log = {
        _id: 'att-' + Math.random().toString(36).substr(2, 9),
        student_id: user.role !== 'student' && student_id ? student_id : user._id,
        student_name: user.role !== 'student' && student_name ? student_name : user.name,
        subject,
        department,
        date: date || new Date().toISOString().split('T')[0],
        status: status || 'present',
        location,
        face_verified: face_verified || false,
        createdAt: new Date()
      };
      memoryDb.attendance.unshift(log);
      return res.json(log);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// --- EXTRA SUPER APPLICATION API ENDPOINTS ---

// 1. QUIZ CHALLENGE API
app.get('/api/quizzes', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  try {
    if (mongoConnected && QuizModel) {
      const list = await QuizModel.find().sort({ createdAt: -1 });
      return res.json(list);
    } else {
      return res.json(memoryDb.quizzes);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/quizzes', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role === 'student') {
    return res.status(403).json({ error: 'Only teachers/admins can publish quizzes.' });
  }

  const { title, subject, department, deadline, questions } = req.body;

  try {
    if (mongoConnected && QuizModel) {
      const q = new QuizModel({ title, subject, department, deadline, questions, submissions: [] });
      await q.save();
      return res.json(q);
    } else {
      const q = {
        _id: 'q-custom-' + Math.random().toString(36).substr(2, 9),
        title, subject, department, deadline, questions,
        submissions: []
      };
      memoryDb.quizzes.unshift(q);
      return res.json(q);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/quizzes/:id/submit', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  const { score, answers } = req.body;

  try {
    if (mongoConnected && QuizModel) {
      const quiz = await QuizModel.findById(req.params.id);
      if (!quiz) return res.status(404).json({ error: 'Quiz not found.' });
      
      const sub = {
        student_id: user._id,
        student_name: user.name,
        score,
        answers,
        submittedAt: new Date().toISOString()
      };
      
      quiz.submissions = quiz.submissions.filter((s: any) => s.student_id !== user._id.toString());
      quiz.submissions.push(sub);
      await quiz.save();
      return res.json(quiz);
    } else {
      const quiz = memoryDb.quizzes.find(q => q._id === req.params.id);
      if (!quiz) return res.status(404).json({ error: 'Quiz not found.' });

      const sub = {
        student_id: user._id,
        student_name: user.name,
        score,
        answers,
        submittedAt: new Date().toISOString()
      };

      quiz.submissions = quiz.submissions.filter((s: any) => s.student_id !== user._id);
      quiz.submissions.push(sub);
      return res.json(quiz);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// 2. LIBRARY API
app.get('/api/books', async (req, res) => {
  try {
    if (mongoConnected && LibraryBookModel) {
      const list = await LibraryBookModel.find().sort({ createdAt: -1 });
      return res.json(list);
    } else {
      return res.json(memoryDb.books);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/books', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role === 'student') return res.status(403).json({ error: 'Unauthorized.' });

  const { title, author, category, isbn, total_copies } = req.body;

  try {
    if (mongoConnected && LibraryBookModel) {
      const b = new LibraryBookModel({ title, author, category, isbn, total_copies, available_copies: total_copies, issues: [] });
      await b.save();
      return res.json(b);
    } else {
      const b = {
        _id: 'b-custom-' + Math.random().toString(36).substr(2, 9),
        title, author, category, isbn, total_copies, available_copies: Number(total_copies),
        issues: []
      };
      memoryDb.books.unshift(b);
      return res.json(b);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/books/:id/issue', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  try {
    if (mongoConnected && LibraryBookModel) {
      const b = await LibraryBookModel.findById(req.params.id);
      if (!b) return res.status(404).json({ error: 'Book not found.' });
      if (b.available_copies <= 0) return res.status(400).json({ error: 'No copies currently available to borrow.' });

      // Check if student already has an active issue
      const active = b.issues.some((i: any) => i.student_id === user._id.toString() && i.status === 'borrowed');
      if (active) return res.status(400).json({ error: 'You have already borrowed a copy of this book.' });

      const transaction = {
        student_id: user._id,
        student_name: user.name,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0], // 14 days
        status: 'borrowed'
      };

      b.available_copies -= 1;
      b.issues.push(transaction);
      await b.save();
      return res.json(b);
    } else {
      const b = memoryDb.books.find(x => x._id === req.params.id);
      if (!b) return res.status(404).json({ error: 'Book not found.' });
      if (b.available_copies <= 0) return res.status(400).json({ error: 'No copies currently available to borrow.' });

      const active = b.issues.some((i: any) => i.student_id === user._id && i.status === 'borrowed');
      if (active) return res.status(400).json({ error: 'You have already borrowed a copy of this book.' });

      const transaction = {
        student_id: user._id,
        student_name: user.name,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0],
        status: 'borrowed'
      };

      b.available_copies -= 1;
      b.issues.push(transaction);
      return res.json(b);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/books/:id/return', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  try {
    if (mongoConnected && LibraryBookModel) {
      const b = await LibraryBookModel.findById(req.params.id);
      if (!b) return res.status(404).json({ error: 'Book not found.' });

      const issueIndex = b.issues.findIndex((i: any) => i.student_id === user._id.toString() && i.status === 'borrowed');
      if (issueIndex === -1) return res.status(400).json({ error: 'No record of borrowing this book.' });

      b.issues[issueIndex].status = 'returned';
      b.issues[issueIndex].return_date = new Date().toISOString().split('T')[0];
      b.available_copies += 1;
      
      await b.save();
      return res.json(b);
    } else {
      const b = memoryDb.books.find(x => x._id === req.params.id);
      if (!b) return res.status(404).json({ error: 'Book not found.' });

      const issueIndex = b.issues.findIndex((i: any) => i.student_id === user._id && i.status === 'borrowed');
      if (issueIndex === -1) return res.status(400).json({ error: 'No record of borrowing this book.' });

      b.issues[issueIndex].status = 'returned';
      b.issues[issueIndex].return_date = new Date().toISOString().split('T')[0];
      b.available_copies += 1;
      return res.json(b);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// 3. FEES MANAGEMENT API
app.get('/api/fees', async (req, res) => {
  try {
    if (mongoConnected && FeeModel) {
      const list = await FeeModel.find().sort({ dueDate: 1 });
      return res.json(list);
    } else {
      return res.json(memoryDb.fees);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/fees', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role === 'student') return res.status(403).json({ error: 'Unauthorized.' });

  const { title, amount, dueDate, desc } = req.body;

  try {
    if (mongoConnected && FeeModel) {
      const newfee = new FeeModel({ title, amount, dueDate, desc, payments: [] });
      await newfee.save();
      return res.json(newfee);
    } else {
      const newfee = {
        _id: 'fee-custom-' + Math.random().toString(36).substr(2, 9),
        title, amount, dueDate, desc, payments: []
      };
      memoryDb.fees.push(newfee);
      return res.json(newfee);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/fees/:id/pay', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  try {
    if (mongoConnected && FeeModel) {
      const fee = await FeeModel.findById(req.params.id);
      if (!fee) return res.status(404).json({ error: 'Fee assignment not found.' });

      const alreadyPaid = fee.payments.some((p: any) => p.student_id === user._id.toString());
      if (alreadyPaid) return res.status(400).json({ error: 'Fess already paid.' });

      const payload = {
        student_id: user._id,
        student_name: user.name,
        pay_date: new Date().toISOString(),
        transaction_id: 'TXN' + Date.now() + Math.floor(Math.random()*1000)
      };

      fee.payments.push(payload);
      await fee.save();
      return res.json(fee);
    } else {
      const fee = memoryDb.fees.find(x => x._id === req.params.id);
      if (!fee) return res.status(404).json({ error: 'Fee assignment not found.' });

      const alreadyPaid = fee.payments.some((p: any) => p.student_id === user._id);
      if (alreadyPaid) return res.status(400).json({ error: 'Fess already paid.' });

      const payload = {
        student_id: user._id,
        student_name: user.name,
        pay_date: new Date().toISOString(),
        transaction_id: 'TXN' + Date.now() + Math.floor(Math.random()*1000)
      };

      fee.payments.push(payload);
      return res.json(fee);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// 4. GRIEVANCES COMPLAINTS API
app.get('/api/complaints', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  try {
    if (mongoConnected && ComplaintModel) {
      let filter = {};
      if (user.role === 'student') {
        filter = { $or: [{ anonymous: true }, { filed_by: user.name }] };
      }
      const list = await ComplaintModel.find(filter).sort({ createdAt: -1 });
      return res.json(list);
    } else {
      let list = [...memoryDb.complaints];
      if (user.role === 'student') {
        list = list.filter(c => c.anonymous || c.filed_by === user.name);
      }
      return res.json(list);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/complaints', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  const { title, description, category, anonymous } = req.body;

  try {
    if (mongoConnected && ComplaintModel) {
      const entry = new ComplaintModel({
        title,
        description,
        category,
        anonymous,
        filed_by: anonymous ? 'Anonymous Student' : user.name,
        department: user.department,
        status: 'pending',
        answer: ''
      });
      await entry.save();
      return res.json(entry);
    } else {
      const entry = {
        _id: 'c-custom-' + Math.random().toString(36).substr(2, 9),
        title, description, category, anonymous,
        filed_by: anonymous ? 'Anonymous Student' : user.name,
        department: user.department,
        status: 'pending',
        answer: '',
        createdAt: new Date()
      };
      memoryDb.complaints.unshift(entry);
      return res.json(entry);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/complaints/:id/resolve', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user || user.role === 'student') return res.status(403).json({ error: 'Unauthorized.' });

  const { answer, status } = req.body;

  try {
    if (mongoConnected && ComplaintModel) {
      const c = await ComplaintModel.findById(req.params.id);
      if (!c) return res.status(404).json({ error: 'Complaint not found.' });
      
      c.status = status || 'resolved';
      c.answer = answer || '';
      await c.save();
      return res.json(c);
    } else {
      const c = memoryDb.complaints.find(x => x._id === req.params.id);
      if (!c) return res.status(404).json({ error: 'Complaint not found.' });

      c.status = status || 'resolved';
      c.answer = answer || '';
      return res.json(c);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// 5. DEPT/CAMPUS CHAT API
app.get('/api/chat', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  try {
    if (mongoConnected && ChatMessageModel) {
      const logs = await ChatMessageModel.find({ department: user.department }).sort({ createdAt: 1 });
      return res.json(logs);
    } else {
      const logs = memoryDb.chatMessages.filter(m => m.department === user.department);
      return res.json(logs.sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chat', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized.' });

  const { message } = req.body;

  try {
    if (mongoConnected && ChatMessageModel) {
      const msg = new ChatMessageModel({
        sender_id: user._id,
        sender_name: user.name,
        sender_role: user.role,
        message,
        department: user.department
      });
      await msg.save();
      return res.json(msg);
    } else {
      const msg = {
        _id: 'ch-custom-' + Math.random().toString(36).substr(2, 9),
        sender_id: user._id,
        sender_name: user.name,
        sender_role: user.role,
        message,
        department: user.department,
        createdAt: new Date()
      };
      memoryDb.chatMessages.push(msg);
      return res.json(msg);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// 6. SERVER-SIDE GEMINI CHATBOT (using @google/genai SDK with clean offline simulated logic fallback to prevent crashes)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build'
    }
  }
});

app.post('/api/gemini/chatbot', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Prompt is required.' });

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("API-KEY_MISSING");
    }

    const sysInstruct = `You are "SISTec AI Guide", the friendly, super-intelligent server-side AI assistant inside Sagar Institute of Science and Technology (SISTec) Super Application.
Your scope: Answer queries about academic schedules, placements (such as TCS, Amazon, etc.), curriculum, virtual library books, department quizzes, lost and found procedures, and general Engineering and Management guidance.
Keep your answers brief, clear, and highly encouraging. Refrain from discussing unrelated commercial topics.
Use elegant and neat markdown formatting.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction: sysInstruct
      }
    });
    return res.json({ text: response.text });

  } catch (err: any) {
    let fallbackText = '';
    const query = message.toLowerCase();
    
    if (query.includes('placement') || query.includes('job') || query.includes('tcs') || query.includes('amazon')) {
      fallbackText = `💡 **SISTec AI Guide (Simulated)**  
At SISTec, our Career Development & Placement Cell is highly active! Here are the active roles:
- **TCS Digital** is recruiting for **Systems Engineers** (Package: **7.0 LPA**), eligibility: CGPA > 7.0 (CS/IT), deadline June 15th. 
- **Amazon** is hiring **Software Dev Interns** (Package: **45.0 LPA**), open to all.
*Ensure your CGPA is above 7.0 and you attend mock coding round prep!*`;
    } else if (query.includes('quiz') || query.includes('score') || query.includes('test') || query.includes('mcq')) {
      fallbackText = `💡 **SISTec AI Guide (Simulated)**  
SISTec has two active MCQ assignment challenges currently active:
1. **Data Structures Challenge (DSA-302)**: Deadline June 14th. Covers stacks (LIFO), BST traversal speeds, and quicksort worst-cases.
2. **DBMS Quiz 1 (DBMS-305)**: Deadline June 18th. Focuses on relational model rules and 4NF schemas.`;
    } else if (query.includes('library') || query.includes('book') || query.includes('borrow')) {
      fallbackText = `💡 **SISTec AI Guide (Simulated)**  
Our campus digitised Library contains major technical textbooks:
- **CLRS (Introduction to Algorithms)**: 4 copies available.
- **Silberschatz (Operating System Concepts)**: 3 copies available.
You can click **Borrow** right in the app's Library portal to check them out for 14 days!`;
    } else {
      fallbackText = `💡 **SISTec AI Guide (Simulated)**  
Welcome to the Sagar Institute of Science & Technology Academics Hub! 
- **Smart QR Attendance**: Double-secured with GPS geo-location validation and live webcam facial structure verification.
- **Fees Balance Ledger**: Standard digital balance display where you can simulate checkout payments and download immediate RGPV fee receipts.
- **Grievance Resolution**: You can privately or anonymously post feedback directly to administrative heads for responsive support.
*(Note: To enable custom deep live AI answers, make sure your 'GEMINI_API_KEY' is configured in settings.)*`;
    }
    
    return res.json({ text: fallbackText });
  }
});


// 7. SERVER-SIDE GEMINI ACADEMIC PERFORMANCE PERFORMANCE ANALYTICS API
app.post('/api/gemini/analytics', async (req, res) => {
  const { attendancePercent, quizSubmissions } = req.body;

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("API-KEY_MISSING");
    }

    const payloadPrompt = `Evaluate this student's academic status at Sagar Institute of Science and Technology (SISTec):
- Cumulative Attendance: ${attendancePercent}% (The mandatory minimum is 75%)
- Done Quizzes: ${JSON.stringify(quizSubmissions || [])}
Produce a 2-sentence highly encouraging evaluation of their standing, noting if they are at risk of a warning letter, and provide 1 practical tip for key improvement. Return in elegant clean text.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: payloadPrompt
    });

    return res.json({ text: response.text });
  } catch (err: any) {
    let fallbackText = `📊 **Academics Standing Indicator**  
`;
    if (attendancePercent < 75) {
      fallbackText += `Attention: Your attendance is **${attendancePercent}%**, which falls below the mandatory threshold of 75%. You are at high risk of registration holds under RGPV guidelines. 
💡 *Tip: Make sure you attend morning laboratory sessions and register any medical notices with the HOD.*`;
    } else {
      fallbackText += `Perfect! Your attendance is at **${attendancePercent}%**, meeting standard academic compliance criteria. Your performance shows commendable consistency. 
💡 *Tip: Aim for the upcoming TCS/Amazon hackathon mock qualifiers to boost your career prospects!*`;
    }
    return res.json({ text: fallbackText });
  }
});


// --- INTEGRATE VITE FOR FE SERVING ---
async function startApp() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Express Full Stack running on http://localhost:${PORT}`);
  });
}

startApp();
