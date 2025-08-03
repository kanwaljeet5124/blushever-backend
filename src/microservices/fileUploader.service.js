const { S3 } = require('@aws-sdk/client-s3');
const multer = require('multer');
const path = require('path');
const config = require('../config/config');
const sharp = require('sharp');

// Cloudflare R2 Configuration
const { endpoint, accessKeyId, secretAccessKey, bucketName, publicUrl } = config.cloudflare.r2;

// Configure S3 client for Cloudflare R2
const s3 = new S3({
  region: "auto",
  endpoint: endpoint,
  credentials: {
    accessKeyId: accessKeyId,
    secretAccessKey: secretAccessKey
  },
  forcePathStyle: true
});

// Image size configurations
const image_sizes = {
  "category": {
    medium: 340,
  },
  "equipments": {
    medium: 170,
  },
  "targets": {
    medium: 230,
  },
  "workout": {
    large: 480,
    medium: 420,
    small: 240
  },
  "nutrition": {
    large: 480,
    medium: 420,
    small: 240
  },
  "trainer_profile": {
    medium: 240,
    small: 80
  },
  "trainer_banner": {
    medium: 480,
  },
  "author": {
    medium: 240,
    small: 80
  },
  "blog": {
    large: 480,
    medium: 420,
    small: 240
  },
  "users": {
    large: 480,
    medium: 150,
    small: 64
  },
  "playlist": {
    large: 480,
    medium: 420,
    small: 240
  }
};

// Aspect ratio configurations
const aspectRatios = {
  category: 2.428,
  equipments: 1.5,
  targets: 1.5,
  workout: 1.5,
  playlist: 1.5,
  nutrition: 1.5,
  trainer_profile: 0.70,
  author: 0.70,
  trainer_banner: 1.5,
  blog: 1.5,
  users: 1,
};

// Helper function to convert names to URL-safe slugs
function convertToSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only images (jpeg, jpg, png, gif, webp) are allowed!'));
    }
  },
});

// Upload function for Cloudflare R2
const uploadToR2 = async (file, module, fileName, folderName = "uploads") => {
  const originalImage = sharp(file.buffer);
  const uploadPromises = [];
  const timestamp = Date.now();

  // Validate module
  const sizes = image_sizes[module];
  if (!sizes) {
    throw new Error(`Invalid module: ${module}`);
  }

  const aspectRatio = aspectRatios[module];
  if (!aspectRatio) {
    throw new Error(`Aspect ratio not defined for module: ${module}`);
  }

  // Process original image
  const originalKey = `${folderName}/original_${timestamp}_${convertToSlug(fileName)}.webp`;
  const originalWebpBuffer = await originalImage.toFormat('webp').toBuffer();

  const originalParams = {
    Bucket: bucketName,
    Key: originalKey,
    Body: originalWebpBuffer,
    ContentType: 'image/webp',
    CacheControl: 'public, max-age=31536000' // 1 year cache
  };

  uploadPromises.push(s3.putObject(originalParams));

  // Generate and upload image variants
  const uploadedVariants = {};
  for (const [sizeName, width] of Object.entries(sizes)) {
    const height = Math.round(width / aspectRatio);
    const variantKey = `${folderName}/${sizeName}_${timestamp}_${convertToSlug(fileName)}.webp`;

    const resizedWebpBuffer = await sharp(file.buffer)
      .resize(width, height, {
        fit: 'cover',
        withoutEnlargement: true,
      })
      .toFormat('webp')
      .toBuffer();

    const resizedParams = {
      Bucket: bucketName,
      Key: variantKey,
      Body: resizedWebpBuffer,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000' // 1 year cache
    };

    await s3.putObject(resizedParams);
    uploadedVariants[sizeName] = {
      key: variantKey,
      url: publicUrl ? `${publicUrl}/${variantKey}` : `https://${bucketName}.${config.cloudflare.r2.accountId}.r2.cloudflarestorage.com/${variantKey}`
    };
  }

  // Wait for all uploads to complete
  await Promise.all(uploadPromises);

  return {
    original: {
      key: originalKey,
      url: publicUrl ? `${publicUrl}/${originalKey}` : `https://${bucketName}.${config.cloudflare.r2.accountId}.r2.cloudflarestorage.com/${originalKey}`
    },
    ...uploadedVariants,
  };
};

// Delete files from R2
const deleteFromR2 = async (keys) => {
  if (!Array.isArray(keys)) {
    keys = [keys];
  }

  const deletePromises = keys.map((key) => {
    const params = {
      Bucket: bucketName,
      Key: key,
    };
    return s3.deleteObject(params);
  });

  return Promise.all(deletePromises);
};

// Delete folder from R2
const deleteFolderFromR2 = async (folderPrefix) => {
  try {
    let continuationToken;
    let deleteCount = 0;

    do {
      const listParams = {
        Bucket: bucketName,
        Prefix: folderPrefix,
        ContinuationToken: continuationToken
      };

      const listedObjects = await s3.listObjectsV2(listParams);

      if (listedObjects.Contents && listedObjects.Contents.length > 0) {
        const deleteParams = {
          Bucket: bucketName,
          Delete: {
            Objects: listedObjects.Contents.map(({ Key }) => ({ Key })),
            Quiet: false
          }
        };

        const deleteResult = await s3.deleteObjects(deleteParams);
        deleteCount += deleteResult.Deleted.length;
      }

      continuationToken = listedObjects.IsTruncated ? listedObjects.NextContinuationToken : undefined;
    } while (continuationToken);

    console.log(`Successfully deleted ${deleteCount} objects from folder "${folderPrefix}"`);
    return { deletedCount: deleteCount };
  } catch (err) {
    console.error(`Error deleting folder "${folderPrefix}":`, err);
    throw err;
  }
};

// Export all functions
module.exports = {
  upload,
  uploadToR2,
  deleteFromR2,
  deleteFolderFromR2,
  // Maintain backward compatibility
  uploadToSpaces: uploadToR2,
  deleteFromSpaces: deleteFromR2,
  deleteFolderFromSpaces: deleteFolderFromR2
};