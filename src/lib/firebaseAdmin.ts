import "server-only";
import {
  initializeApp,
  getApps,
  cert,
  applicationDefault,
  type App,
} from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getAuth, type Auth } from "firebase-admin/auth";

/**
 * Lazily initialise a single firebase-admin app.
 *
 * Credentials are resolved in this order:
 *  1. FIREBASE_SERVICE_ACCOUNT  — full JSON blob inline (handy for hosting envs)
 *  2. GOOGLE_APPLICATION_CREDENTIALS — path to a service-account.json file
 *  3. Application Default Credentials (gcloud / metadata server)
 */
let app: App | undefined;

function resolveApp(): App {
  if (app) return app;
  const existing = getApps();
  if (existing.length) {
    app = existing[0];
    return app;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (inlineJson) {
    const parsed = JSON.parse(inlineJson);
    app = initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id ?? projectId,
    });
  } else {
    // Uses GOOGLE_APPLICATION_CREDENTIALS path or ADC.
    app = initializeApp({
      credential: applicationDefault(),
      projectId,
    });
  }
  return app;
}

export function db(): Firestore {
  return getFirestore(resolveApp());
}

export function auth(): Auth {
  return getAuth(resolveApp());
}

/** True when some form of credentials appears to be configured. */
export function hasFirebaseCredentials(): boolean {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS
  );
}
