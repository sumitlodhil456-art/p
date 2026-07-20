const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

// Ensure uploads folder exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Use memoryStorage so we can pipe through sharp for compression
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|mp3|wav|m4a|aac/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype) || file.mimetype.startsWith('audio/');

  if (extname || mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only images and audio files are allowed!'));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB max raw upload
  }
});

/**
 * Middleware: compress uploaded image to ≤50KB using sharp,
 * then save it to disk. Attaches file.filename and file.path
 * to req.files / req.file just like diskStorage would.
 *
 * Call AFTER multer: router.post('/route', upload.single('field'), compressImage, handler)
 */
const compressImage = async (req, res, next) => {
  try {
    // Handle both single file (req.file) and multiple field uploads (req.files)
    const filesToProcess = [];

    if (req.file) {
      filesToProcess.push({ field: 'single', file: req.file });
    } else if (req.files) {
      // req.files can be an object (fields) or an array
      if (Array.isArray(req.files)) {
        req.files.forEach(f => filesToProcess.push({ field: 'array', file: f }));
      } else {
        Object.keys(req.files).forEach(fieldName => {
          req.files[fieldName].forEach(f =>
            filesToProcess.push({ field: fieldName, file: f })
          );
        });
      }
    }

    for (const item of filesToProcess) {
      const { file } = item;
      if (!file || !file.buffer) continue;

      const isAudio = file.mimetype.startsWith('audio/') || file.originalname.match(/\.(mp3|wav|m4a|aac)$/i);
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const filename = `${file.fieldname}-${uniqueSuffix}${isAudio ? path.extname(file.originalname) : '.jpg'}`;
      const outputPath = path.join(uploadDir, filename);

      let outputBuffer;
      let finalMimeType = file.mimetype;

      if (isAudio) {
        // Skip compression for audio files
        outputBuffer = file.buffer;
      } else {
        // Compress: start at quality 80, shrink until <=50KB
        let quality = 80;
        do {
          outputBuffer = await sharp(file.buffer)
            .rotate() // auto-rotate from EXIF
            .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality, progressive: true })
            .toBuffer();
          quality -= 10;
        } while (outputBuffer.length > 50 * 1024 && quality > 10);
        finalMimeType = 'image/jpeg';
      }

      fs.writeFileSync(outputPath, outputBuffer);

      // Patch file object like diskStorage result
      file.filename = filename;
      file.path = outputPath;
      file.size = outputBuffer.length;
      file.mimetype = finalMimeType;
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { upload, compressImage };
