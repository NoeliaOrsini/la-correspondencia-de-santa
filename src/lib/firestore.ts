import { Firestore } from "@google-cloud/firestore";

let dbInstance: Firestore | null = null;

export function getFirestore(): Firestore {
  if (!dbInstance) {
    dbInstance = new Firestore({
      projectId: process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-7mne6x",
    });
  }
  return dbInstance;
}