#!/usr/bin/env node
/**
 * Firestore schema discovery.
 *
 * Lists top-level collections, samples a few docs from each, and prints the
 * field names + inferred types. Use the output to set the FIRESTORE_* vars in
 * .env.local so the dashboard queries match your real data.
 *
 *   npm run discover
 *
 * Requires GOOGLE_APPLICATION_CREDENTIALS (or FIREBASE_SERVICE_ACCOUNT) and
 * FIREBASE_PROJECT_ID — load them from .env.local automatically below.
 */
import { readFileSync, existsSync } from "node:fs";
import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// minimal .env.local loader (no dependency)
function loadEnv() {
  const path = ".env.local";
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2].replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadEnv();

const inline = process.env.FIREBASE_SERVICE_ACCOUNT;
initializeApp(
  inline
    ? { credential: cert(JSON.parse(inline)), projectId: JSON.parse(inline).project_id }
    : { credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID }
);

const db = getFirestore();

function typeOf(v) {
  if (v === null) return "null";
  if (v && typeof v.toDate === "function") return "timestamp";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

const SAMPLE = 25;

const collections = await db.listCollections();
if (!collections.length) {
  console.log("⚠️  No top-level collections found (or insufficient permissions).");
  process.exit(0);
}

console.log(`\n📚 Found ${collections.length} top-level collection(s):\n`);

for (const col of collections) {
  const snap = await col.limit(SAMPLE).get();
  const countSnap = await col.count().get().catch(() => null);
  const count = countSnap ? countSnap.data().count : "?";
  console.log(`── ${col.id}  (≈${count} docs, sampled ${snap.size})`);

  const fields = new Map(); // field -> Set(types)
  const timestampFields = new Set();
  for (const doc of snap.docs) {
    for (const [k, v] of Object.entries(doc.data())) {
      if (!fields.has(k)) fields.set(k, new Set());
      const t = typeOf(v);
      fields.get(k).add(t);
      if (t === "timestamp") timestampFields.add(k);
    }
  }
  for (const [field, types] of [...fields.entries()].sort()) {
    console.log(`     • ${field}: ${[...types].join(" | ")}`);
  }
  if (timestampFields.size) {
    console.log(`     → timestamp candidates: ${[...timestampFields].join(", ")}`);
  }
  console.log("");
}

console.log("Set FIRESTORE_USERS_COLLECTION / FIRESTORE_USER_CREATED_FIELD /");
console.log("FIRESTORE_USER_LASTACTIVE_FIELD in .env.local based on the above.\n");
process.exit(0);
