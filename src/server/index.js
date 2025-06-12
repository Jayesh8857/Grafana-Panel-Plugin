const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3001;

// Create 'assets' folder if not exists
const assetsDir = path.join(__dirname, 'assets');
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir);
}

// Setup CORS to allow frontend requests
app.use(cors());

// Serve static files from 'assets'
app.use('/assets', express.static(assetsDir));

// Multer setup for file upload destination and filename
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, assetsDir);
  },
  filename: function (req, file, cb) {
    // Use original filename or you can generate unique name here
    cb(null, Date.now() + '-' + file.originalname);
  },
});
const upload = multer({ storage: storage });

// Upload endpoint
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  // Send back filename to frontend
  res.json({ filename: req.file.filename });
});

app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
});
