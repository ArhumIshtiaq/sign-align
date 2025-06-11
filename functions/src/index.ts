// functions/src/index.ts

// v2 Imports
import { onObjectFinalized, StorageEvent } from "firebase-functions/v2/storage";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { HttpsError, onCall, CallableRequest } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";

// Firebase Admin SDK
import * as admin from "firebase-admin";

// Node.js Modules
import { parse } from "csv-parse/sync";
import * as os from "os";
import * as path from "path";
import * as fs from "fs";

// Initialize Firebase Admin
admin.initializeApp();
const db = admin.firestore();

// --- Storage Trigger for CSV Processing ---
export const processSentenceUpload = onObjectFinalized(async (event: StorageEvent) => {
  const fileBucket = event.data.bucket;
  const filePath = event.data.name;
  const contentType = event.data.contentType;

  if (!filePath || !filePath.startsWith("uploads/")) {
    logger.log("Not a file in the uploads directory.");
    return;
  }
  if (!contentType || !contentType.includes("csv")) {
    logger.log("This is not a CSV file.");
    return;
  }

  const bucket = admin.storage().bucket(fileBucket);
  const tempFilePath = path.join(os.tmpdir(), path.basename(filePath));
  await bucket.file(filePath).download({ destination: tempFilePath });
  logger.log("File downloaded locally to", tempFilePath);

  const fileContent = fs.readFileSync(tempFilePath, "utf8");
  const records = parse(fileContent, { columns: true, skip_empty_lines: true });
  const batch = db.batch();
  const sentencesCollection = db.collection("sentences");
  let count = 0;

  for (const record of records) {
    if (record.text && typeof record.text === "string" && record.text.trim() !== "") {
      const newSentenceRef = sentencesCollection.doc();
      batch.set(newSentenceRef, {
        text: record.text.trim(),
        status: "pending_annotation",
        annotationCount: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      count++;
    }
  }

  if (count > 0) {
    await batch.commit();
    logger.log(`Successfully added ${count} new sentences.`);
  }

  fs.unlinkSync(tempFilePath);
  return bucket.file(filePath).delete();
});


// --- Callable Function to Get a Task ---
export const getTaskForAnnotation = onCall(async (request: CallableRequest) => { // <-- CORRECT type
    // Now, request.auth is correctly recognized.
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "The function must be called while authenticated.");
    }
  
    // The rest of the function is correct.
    const query = db.collection("sentences").where("status", "==", "pending_annotation").limit(10);
    const snapshot = await query.get();
  
    if (snapshot.empty) {
      throw new HttpsError("not-found", "No available tasks found.");
    }
  
    const sentence = snapshot.docs[0];
    return { id: sentence.id, text: sentence.data().text };
  });


// --- Firestore Trigger for Consensus Check ---
const N = 3; // Redundancy Quota

export const onGlossCreate = onDocumentCreated("sentences/{sentenceId}/glosses/{glossId}", async (event) => {
  const sentenceId = event.params.sentenceId;
  const sentenceRef = db.collection("sentences").doc(sentenceId);

  const glossesSnapshot = await sentenceRef.collection("glosses").get();
  const submissions = glossesSnapshot.docs.map((doc) => doc.data());

  if (submissions.length < N) {
    logger.log(`Sentence ${sentenceId} has ${submissions.length}/${N} submissions. Waiting.`);
    return null;
  }

  await sentenceRef.update({ status: "pending_review" });
  logger.log(`Sentence ${sentenceId} locked for review.`);

  const firstGlossString = JSON.stringify(submissions[0].glossTokens);
  const allIdentical = submissions.every((s) => JSON.stringify(s.glossTokens) === firstGlossString);

  if (allIdentical) {
    logger.log(`Consensus reached for ${sentenceId}. Auto-approving.`);
    await sentenceRef.update({
      status: "approved",
      approvedGlossId: glossesSnapshot.docs[0].id,
    });
    // TODO: Add reputation points to the contributors
  } else {
    logger.log(`Conflict found for ${sentenceId}. Needs manual review.`);
  }

  return null;
});