const { firebase } = require('./config');
const admin = require('firebase-admin');

// Only initialize Firebase if not in test environment or if test credentials are provided
if (process.env.NODE_ENV !== 'test' || process.env.FIREBASE_TEST_INIT === 'true') {
  try {
    const firebaseJson = {
      type: firebase.type,
      project_id: firebase.project_id,
      private_key_id: firebase.private_key_id,
      private_key: firebase.private_key?.replace(/\\n/g, '\n'), // Handle newline characters
      client_email: firebase.client_email,
      client_id: firebase.client_id,
      auth_uri: firebase.auth_uri,
      token_uri: firebase.token_uri,
      auth_provider_x509_cert_url: firebase.auth_provider_x509_cert_url,
      client_x509_cert_url: firebase.client_x509_cert_url,
      universe_domain: firebase.universe_domain,
    };

    // Skip initialization if in test mode without proper credentials
    if (process.env.NODE_ENV === 'test' && !firebase.private_key) {
      console.warn('Firebase initialization skipped in test mode - using mock authentication');
      admin.initializeApp({ projectId: 'test-project' });
    } else {
      admin.initializeApp({
        credential: admin.credential.cert(firebaseJson),
      });
    }
  } catch (error) {
    if (process.env.NODE_ENV === 'test') {
      console.warn('Firebase initialization failed in test mode - using mock authentication');
      admin.initializeApp({ projectId: 'test-project' });
    } else {
      throw new Error(`Firebase initialization failed: ${error.message}`);
    }
  }
} else {
  // Mock Firebase for tests
  admin.initializeApp({ projectId: 'test-project' });
}

// Add test methods when in test environment
if (process.env.NODE_ENV === 'test') {
  admin.test = {
    overrideAuth: (user) => {
      admin.auth().verifyIdToken = async (token) => {
        if (token === 'valid-test-token') {
          return user || { uid: 'test-user-id' };
        }
        throw new Error('Invalid token');
      };
    },
    resetAuth: () => {
      admin.auth().verifyIdToken = jest.fn().mockImplementation((token) => {
        if (token === 'valid-test-token') {
          return Promise.resolve({ uid: 'test-user-id' });
        }
        return Promise.reject(new Error('Invalid token'));
      });
    },
  };
  // Initialize with default test auth
  admin.test.resetAuth();
}

module.exports = admin;