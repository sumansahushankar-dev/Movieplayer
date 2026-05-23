import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

let isFirebaseDemoMode = true;
let app: any = null;
let db: any = null;
let auth: any = null;

// Determine if the loaded config contains actual credentials
if (firebaseConfig && 
    firebaseConfig.apiKey && 
    firebaseConfig.apiKey !== 'placeholder-api-key' && 
    !firebaseConfig.apiKey.includes('placeholder')) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    const databaseId = (firebaseConfig as any).firestoreDatabaseId || undefined;
    db = getFirestore(app, databaseId);
    auth = getAuth(app);
    isFirebaseDemoMode = false;
    console.log("Firebase sync engine started successfully.");

    // Validate connection to Firestore
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        console.log("Firestore integration validated: successfully contacted database server.");
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. The client is offline.");
        } else {
          console.log("Firestore connection check completed (expected response or network check run).");
        }
      }
    };
    testConnection();
  } catch (err) {
    console.warn("Failed to initialize Firebase SDK. Falling back to offline client storage.", err);
    isFirebaseDemoMode = true;
  }
} else {
  console.log("Using supercharged local storage simulator engine (Demo mode). Configure Firebase in AI Studio for cloud sync.");
}

export { app, db, auth, isFirebaseDemoMode };
export default app;
