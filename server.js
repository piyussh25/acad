

const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const axios = require('axios');
const multer = require('multer');
const { google } = require('googleapis');
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const port = 3001;

const DB_FILE = path.join(__dirname, 'db.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  },
});
const upload = multer({ storage: storage });

// Helper functions to read/write from db.json
const readDB = () => {
  if (!fs.existsSync(DB_FILE)) {
    return { users: [], subjects: [] }; // Initialize with subjects array
  }
  const data = fs.readFileSync(DB_FILE, 'utf8');
  const db = JSON.parse(data);
  if (!db.subjects) {
    db.subjects = []; // Ensure subjects array exists
  }
  return db;
};

const writeDB = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
};

// Google Drive Content Extraction (for publicly accessible files)
async function getGoogleDriveContent(fileId) {
  try {
    // Using Google Docs export for plain text
    const response = await axios.get(`https://docs.google.com/document/d/${fileId}/export?format=txt`, {
      responseType: 'text',
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching Google Drive content for ID ${fileId}:`, error.message);
    return null;
  }
}

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR)); // Serve uploaded files statically

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Admin Login
app.post('/api/admin-login', (req, res) => {
  const { password } = req.body;
  if (password === 'piyush25') {
    res.json({ message: 'Admin login successful' });
  } else {
    res.status(401).json({ message: 'Invalid admin password' });
  }
});

// Get Subjects
app.get('/api/subjects', (req, res) => {
  const db = readDB();
  res.json({ subjects: db.subjects });
});

// Add Subject (with PDF upload, Google Drive Link, and Syllabus)
app.post('/api/add-subject', upload.fields([{ name: 'pdfFile', maxCount: 1 }, { name: 'syllabusFile', maxCount: 1 }]), async (req, res) => {
  const { name, bookName, material, pdfUrl, driveLink, syllabusUrl } = req.body;
  const db = readDB();

  if (db.subjects.find(s => s.name.toLowerCase() === name.toLowerCase())) {
    return res.status(400).json({ message: 'Subject already exists' });
  }

  let pdfPath = pdfUrl; // Default to URL if provided
  if (req.files && req.files.pdfFile && req.files.pdfFile[0]) {
    pdfPath = `/uploads/${req.files.pdfFile[0].filename}`; // Use local path if file uploaded
  }

  let syllabusPath = syllabusUrl; // Default to URL if provided
  if (req.files && req.files.syllabusFile && req.files.syllabusFile[0]) {
    syllabusPath = `/uploads/${req.files.syllabusFile[0].filename}`; // Use local path if file uploaded
  }

  const newSubject = { name, bookName, material, pdf: pdfPath, driveLink, syllabus: syllabusPath };
  db.subjects.push(newSubject);
  writeDB(db);
  res.status(201).json({ message: 'Subject added successfully', subject: newSubject });
});

// User Registration
app.post('/api/register', (req, res) => {
  const { id, password, name, branch } = req.body;
  const db = readDB();

  if (db.users.find(u => u.id === id)) {
    return res.status(400).json({ message: 'User ID already exists' });
  }

  const newUser = { id, password, name, branch: branch || 'CSDS', exams: [] };
  db.users.push(newUser);
  writeDB(db);
  res.status(201).json({ message: 'Registration successful', user: { id: newUser.id, name: newUser.name, branch: newUser.branch } });
});

// User Login
app.post('/api/login', (req, res) => {
  const { id, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.id === id && u.password === password);

  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  res.json({ message: 'Login successful', user: { id: user.id, name: user.name, branch: user.branch, exams: user.exams } });
});

// Get User Data
app.get('/api/user-data/:userId', (req, res) => {
  const { userId } = req.params;
  const db = readDB();
  const user = db.users.find(u => u.id === userId);
  if (user) {
    res.json({ user: { id: user.id, name: user.name, branch: user.branch, exams: user.exams } });
  } else {
    res.status(404).json({ message: 'User not found' });
  }
});

// Save Study Plan (Roadmap and initial Daily Plan)
app.post('/api/save-study-plan', (req, res) => {
  const { userId, examName, examDate, subjects, studyTime, preparedness, roadmap } = req.body;
  const db = readDB();
  const userIndex = db.users.findIndex(u => u.id === userId);

  if (userIndex !== -1) {
    const newExam = {
      examName,
      examDate,
      subjects,
      studyTime,
      preparedness,
      roadmap: roadmap.map(week => ({ ...week, dailyPlan: [], completed: false })) // Initialize dailyPlan and completion
    };
    db.users[userIndex].exams.push(newExam);
    writeDB(db);
    res.json({ message: 'Study plan saved', exam: newExam });
  } else {
    res.status(404).json({ message: 'User not found' });
  }
});

// Update Daily Task Completion
app.post('/api/update-task-completion', (req, res) => {
  const { userId, examName, week, day, completed } = req.body;
  const db = readDB();
  const userIndex = db.users.findIndex(u => u.id === userId);

  if (userIndex !== -1) {
    const exam = db.users[userIndex].exams.find(e => e.examName === examName);
    if (exam) {
      const weekData = exam.roadmap.find(w => w.week === week);
      if (weekData) {
        const dayTask = weekData.dailyPlan.find(d => d.day === day);
        if (dayTask) {
          dayTask.completed = completed;
          writeDB(db);
          res.json({ message: 'Task updated successfully' });
        } else {
          res.status(404).json({ message: 'Day task not found' });
        }
      } else {
        res.status(404).json({ message: 'Week not found' });
      }
    } else {
      res.status(404).json({ message: 'Exam not found' });
    }
  } else {
    res.status(404).json({ message: 'User not found' });
  }
});

app.post('/api/generate-roadmap', async (req, res) => {
  const { examName, examDate, subjects, studyTime, preparedness } = req.body;

  let prompt = `
    Create a personalized 2-4 week study roadmap for a student preparing for the "${examName}" exam on ${examDate}.

    Student's Details:
    - Subjects: ${subjects}
    - Daily Study Time: ${studyTime} hours
    - Current Preparedness: ${preparedness}%

    The roadmap should be broken down week by week, with specific goals for each week. Prioritize the weak subjects. The output should be a JSON array of objects, where each object has a "week" and a "goal" property.

    Example Output:
    [
      { "week": 1, "goal": "Focus on weak areas in Algebra and Chemistry" },
      { "week": 2, "goal": "Revise all subjects, take mock tests" }
    ]
  `;

  // Fetch subject details from db.json
  const db = readDB();
  const selectedSubjectData = db.subjects.find(s => s.name === subjects);

  if (selectedSubjectData) {
    let materialContent = '';
    if (selectedSubjectData.bookName) {
      materialContent += `Book: ${selectedSubjectData.bookName}. `;
    }
    if (selectedSubjectData.material) {
      materialContent += `Additional Material: ${selectedSubjectData.material}. `;
    }
    if (selectedSubjectData.pdf) {
      try {
        let pdfBuffer;
        if (selectedSubjectData.pdf.startsWith('/uploads/')) {
          // Read from local file system if it's an uploaded PDF
          const localPdfPath = path.join(__dirname, selectedSubjectData.pdf);
          pdfBuffer = fs.readFileSync(localPdfPath);
        } else {
          // Download from URL if it's an external PDF
          const response = await axios.get(selectedSubjectData.pdf, { responseType: 'arraybuffer' });
          pdfBuffer = response.data;
        }
        const data = await pdfParse(pdfBuffer);
        materialContent += `Content from PDF: ${data.text.substring(0, 1000)}...`; // Limit PDF content to 1000 chars
      } catch (pdfError) {
        console.error('Error parsing PDF:', pdfError.message);
        materialContent += `(Could not process PDF from ${selectedSubjectData.pdf}).`;
      }
    }
    if (selectedSubjectData.driveLink) {
      try {
        const driveFileId = selectedSubjectData.driveLink.match(/[-\w]{25,}/);
        if (driveFileId && driveFileId[0]) {
          const driveContent = await getGoogleDriveContent(driveFileId[0]);
          if (driveContent) {
            materialContent += `Content from Google Drive: ${driveContent.substring(0, 1000)}...`; // Limit Drive content
          }
        }
      } catch (driveError) {
        console.error('Error processing Google Drive link:', driveError.message);
        materialContent += `(Could not process Google Drive link ${selectedSubjectData.driveLink}).`;
      }
    }
    if (selectedSubjectData.syllabus) {
      try {
        let syllabusContent = '';
        if (selectedSubjectData.syllabus.startsWith('/uploads/')) {
          const localSyllabusPath = path.join(__dirname, selectedSubjectData.syllabus);
          if (localSyllabusPath.endsWith('.pdf')) {
            const pdfBuffer = fs.readFileSync(localSyllabusPath);
            const data = await pdfParse(pdfBuffer);
            syllabusContent = data.text;
          } else {
            syllabusContent = fs.readFileSync(localSyllabusPath, 'utf8');
          }
        } else {
          // Assume URL is a PDF or text file
          const response = await axios.get(selectedSubjectData.syllabus, { responseType: 'arraybuffer' });
          if (selectedSubjectData.syllabus.endsWith('.pdf')) {
            const data = await pdfParse(response.data);
            syllabusContent = data.text;
          } else {
            syllabusContent = response.data.toString('utf8');
          }
        }
        materialContent += `Syllabus Content: ${syllabusContent.substring(0, 1000)}...`; // Limit syllabus content
      } catch (syllabusError) {
        console.error('Error processing syllabus:', syllabusError.message);
        materialContent += `(Could not process syllabus from ${selectedSubjectData.syllabus}).`;
      }
    }

    prompt = `
      I am preparing for the "${examName}" exam on ${examDate}.
      My current preparedness is ${preparedness}%.
      I need to prepare for ${subjects}. Please design a 2-4 week study plan for me,
      taking complete reference from the provided materials:
      ${materialContent}
      My daily study time is ${studyTime} hours.

      The roadmap should be broken down week by week, with specific goals for each week, strictly adhering to the content and structure of the mentioned materials.
      The output should be a JSON array of objects, where each object has a "week" and a "goal" property.

      Example Output:
      [
        { "week": 1, "goal": "Cover Chapters 1-3: Introduction, Operating System Structures, Processes." },
        { "week": 2, "goal": "Cover Chapters 4-6: Threads, CPU Scheduling, Process Synchronization." }
      ]
    `;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = await response.text();

    // Log the raw response for debugging
    console.log('Raw Gemini API Response (Roadmap):', text);

    // More robust cleaning to extract only JSON
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/);
    if (jsonMatch && jsonMatch[1]) {
      text = jsonMatch[1];
    } else {
      // Fallback if markdown not found, try to find first { or [ and last } or ]
      const firstBrace = text.indexOf('{');
      const firstBracket = text.indexOf('[');
      const lastBrace = text.lastIndexOf('}');
      const lastBracket = text.lastIndexOf(']');

      let startIndex = -1;
      let endIndex = -1;

      if (firstBrace !== -1 && lastBrace !== -1) {
        startIndex = firstBrace;
        endIndex = lastBrace + 1;
      }
      if (firstBracket !== -1 && lastBracket !== -1) {
        if (startIndex === -1 || firstBracket < startIndex) {
          startIndex = firstBracket;
          endIndex = lastBracket + 1;
        }
      }

      if (startIndex !== -1 && endIndex !== -1) {
        text = text.substring(startIndex, endIndex);
      }
    }

    console.log('Cleaned API Response (Roadmap):', text);

    res.json(JSON.parse(text));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate roadmap' });
  }
});

app.post('/api/generate-daily-plan', async (req, res) => {
  const { goal, studyTime, preparedness } = req.body;

  const prompt = `
    My goal for this week is: "${goal}".
    I can study for ${studyTime} hours each day.
    My current preparedness level is ${preparedness} %.

    Based on this, create a detailed daily planner for the next 7 days (Day 1 to Day 7).
    The output should be a JSON array of objects, where each object has a "day" and a "task" property.

    Example Output:
    [
      { "day": "Day 1", "task": "Review chapter 1 of Algebra and do 10 practice problems." },
      { "day": "Day 2", "task": "Read chapter 2 of Algebra and summarize the key concepts." }
    ]
  `;

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = await response.text();

    // Log the raw response for debugging
    console.log('Raw Gemini API Response (Daily Plan):', text);

    // More robust cleaning to extract only JSON
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/);
    if (jsonMatch && jsonMatch[1]) {
      text = jsonMatch[1];
    } else {
      // Fallback if markdown not found, try to find first { or [ and last } or ]
      const firstBrace = text.indexOf('{');
      const firstBracket = text.indexOf('[');
      const lastBrace = text.lastIndexOf('}');
      const lastBracket = text.lastIndexOf(']');

      let startIndex = -1;
      let endIndex = -1;

      if (firstBrace !== -1 && lastBrace !== -1) {
        startIndex = firstBrace;
        endIndex = lastBrace + 1;
      }
      if (firstBracket !== -1 && lastBracket !== -1) {
        if (startIndex === -1 || firstBracket < startIndex) {
          startIndex = firstBracket;
          endIndex = lastBracket + 1;
        }
      }

      if (startIndex !== -1 && endIndex !== -1) {
        text = text.substring(startIndex, endIndex);
      }
    }

    console.log('Cleaned Daily Plan Response:', text);

    res.json(JSON.parse(text));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate daily plan' });
  }
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
