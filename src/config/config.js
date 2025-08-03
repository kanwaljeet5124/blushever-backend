const Joi = require('joi');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../../.env') });

// Helper function for environment-specific validation
const whenTest = {
  is: 'test',
  then: Joi.string().optional().default('test-value'),
  otherwise: Joi.string()
};

// schema of env files for validation
const envVarsSchema = Joi.object()
  .keys({
    NODE_ENV: Joi.string()
      .valid('test', 'development', 'production')
      .required(),
    PORT: Joi.number().default(8082),
    MONGODB_URL: Joi.when('NODE_ENV', whenTest),
    JWT_SECRET: Joi.when('NODE_ENV', whenTest),
    // JWT_EXPIRES_IN: Joi.when('NODE_ENV', whenTest),
    // JWT_COOKIE_EXPIRES_IN: Joi.when('NODE_ENV', whenTest),
    ALLOWED_ORIGINS: Joi.when('NODE_ENV', whenTest),
    ALLOWED_API_KEYS: Joi.when('NODE_ENV', {
      is: 'test',
      then: Joi.string().optional().default('API-TEST'),
      otherwise: Joi.string().required()
    }),
    SPOTIFY_CLIENT_ID: Joi.when('NODE_ENV', whenTest),
    SPOTIFY_CLIENT_SECRET: Joi.when('NODE_ENV', whenTest),
    FIREBASE_TYPE: Joi.when('NODE_ENV', whenTest),
    FIREBASE_PROJECT_ID: Joi.when('NODE_ENV', whenTest),
    FIREBASE_API_KEY: Joi.when('NODE_ENV', whenTest),
    FIREBASE_PRIVATE_KEY_ID: Joi.when('NODE_ENV', whenTest),
    FIREBASE_PRIVATE_KEY: Joi.when('NODE_ENV', whenTest),
    FIREBASE_CLIENT_EMAIL: Joi.when('NODE_ENV', whenTest),
    FIREBASE_CLIENT_ID: Joi.when('NODE_ENV', whenTest),
    FIREBASE_AUTH_URI: Joi.when('NODE_ENV', whenTest),
    FIREBASE_TOKEN_URI: Joi.when('NODE_ENV', whenTest),
    FIREBASE_AUTH_PROVIDER_X509_CERT_URL: Joi.when('NODE_ENV', whenTest),
    FIREBASE_CLIENT_X509_CERT_URL: Joi.when('NODE_ENV', whenTest),
    FIREBASE_UNIVERSE_DOMAIN: Joi.when('NODE_ENV', whenTest)
  })
  .unknown();

// validating the process.env object that contains all the env variables
const { value: envVars, error } = envVarsSchema.prefs({ errors: { label: 'key' } }).validate(process.env);

// throw error if the validation fails or results into false
if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

// For test environment, we'll override the MongoDB URL with the memory server URL if it exists
const getMongoUrl = () => {
  if (envVars.NODE_ENV === 'test' && global.__MONGO_URI__) {
    return global.__MONGO_URI__;
  }
  return envVars.MONGODB_URL + (envVars.NODE_ENV === 'test' ? '-test' : '');
};

module.exports = {
  env: envVars.NODE_ENV,
  port: envVars.PORT,
  JWT_SECRET: envVars.JWT_SECRET || 'test-secret',
  // JWT_EXPIRES_IN: envVars.JWT_EXPIRES_IN || '1d',
  // JWT_COOKIE_EXPIRES_IN: envVars.JWT_COOKIE_EXPIRES_IN || '1',
  ALLOWED_ORIGINS: envVars.ALLOWED_ORIGINS || '*',
  ALLOWED_API_KEYS: envVars.ALLOWED_API_KEYS || 'API-TEST',
  SPOTIFY_CLIENT_ID: envVars.SPOTIFY_CLIENT_ID,
  SPOTIFY_CLIENT_SECRET: envVars.SPOTIFY_CLIENT_SECRET,
  // aws: {
  //   s3: {
  //     name: envVars.AWS_S3_BUCKET,
  //     region: envVars.AWS_S3_REGION,
  //     accessKeyId: envVars.AWS_S3_ACCESS_KEY_ID,
  //     secretAccessKey: envVars.AWS_S3_SECRET_ACCESS_KEY,
  //   },
  // },
  cloudflare: {
    r2: {
      endpoint: 'https://7ec6c3b59b4801f2994d518529dc4078.r2.cloudflarestorage.com',
      accountId: '7ec6c3b59b4801f2994d518529dc4078',
      accessKeyId: '9a0de6413d02ad3faa45347a4f4d0ff2',
      secretAccessKey: '42a995485aa7c1381da7b440e56f688c0f8d12ee8dc211d110c03b0e3771af53',
      bucketName: 'blushever',
    }
  },
  mongoose: {
    url: getMongoUrl(),
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    },
  },
  firebase: {
    type: envVars.FIREBASE_TYPE,
    project_id: envVars.FIREBASE_PROJECT_ID,
    api_key: envVars.FIREBASE_API_KEY,
    private_key_id: envVars.FIREBASE_PRIVATE_KEY_ID,
    private_key: envVars.FIREBASE_PRIVATE_KEY,
    client_email: envVars.FIREBASE_CLIENT_EMAIL,
    client_id: envVars.FIREBASE_CLIENT_ID,
    auth_uri: envVars.FIREBASE_AUTH_URI,
    token_uri: envVars.FIREBASE_TOKEN_URI,
    auth_provider_x509_cert_url: envVars.FIREBASE_AUTH_PROVIDER_X509_CERT_URL,
    client_x509_cert_url: envVars.FIREBASE_CLIENT_X509_CERT_URL,
    universe_domain: envVars.FIREBASE_UNIVERSE_DOMAIN,
  },
};