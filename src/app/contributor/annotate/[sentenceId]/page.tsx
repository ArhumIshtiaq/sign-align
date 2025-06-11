// src/app/contributor/annotate/[sentenceId]/page.tsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, runTransaction, collection } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { toast } from 'sonner';
import { AnnotationEditor } from '@/components/AnnotationEditor';

interface Task {
  id: string;
  text: string;
}

export default function AnnotationPage({ params }: { params: { sentenceId: string } }) {
  const [task, setTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const { sentenceId } = params;

  const fetchSentence = useCallback(async () => {
    setIsLoading(true);
    const docRef = doc(db, 'sentences', sentenceId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      setTask({ id: docSnap.id, text: docSnap.data().text });
    } else {
      toast.error("Task not found", {
        description: "This task may have already been completed. You will be redirected.",
      });
      router.push('/contributor');
    }
    setIsLoading(false);
  }, [sentenceId, router]);

  useEffect(() => {
    fetchSentence();
  }, [fetchSentence]);

  const handleAnnotationSubmit = async (glossTokens: string[]) => {
    if (!auth.currentUser || !task) return;
    setIsSubmitting(true);

    // --- THIS IS THE REFACTORED AND CORRECTED SECTION ---
    // We create the promise and pass it directly to toast.promise.
    // We also explicitly type the Promise constructor with <string>
    // to remove any ambiguity for the TypeScript compiler.

    const promise = new Promise<string>(async (resolve, reject) => {
      const sentenceRef = doc(db, 'sentences', task.id);
      try {
        await runTransaction(db, async (transaction) => {
          const sentenceDoc = await transaction.get(sentenceRef);
          if (!sentenceDoc.exists()) {
            // Reject with an Error object for better debugging
            return reject(new Error("Sentence does not exist!"));
          }

          const glossesColRef = collection(db, 'sentences', task.id, 'glosses');
          const newGlossRef = doc(glossesColRef);

          transaction.set(newGlossRef, {
            userId: auth.currentUser!.uid,
            userEmail: auth.currentUser!.email,
            glossTokens: glossTokens,
            createdAt: new Date(),
          });
          const newCount = (sentenceDoc.data().annotationCount || 0) + 1;
          transaction.update(sentenceRef, { annotationCount: newCount });
        });
        // Resolve with the success message
        resolve("Your annotation has been submitted successfully.");
      } catch (error) {
        console.error("Submission failed: ", error);
        // Reject with a user-friendly error message
        reject("The submission failed. Please try again.");
      }
    });

    // Pass the created promise to sonner
    toast.promise(promise, {
      loading: 'Submitting annotation...',
      success: (message) => {
        router.push('/contributor');
        return message;
      },
      error: (errorMessage) => {
        // If the promise was rejected with an Error object, use its message
        if (errorMessage instanceof Error) {
          return errorMessage.message;
        }
        return errorMessage;
      },
      finally: () => setIsSubmitting(false),
    });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading task...</div>;
  }

  if (!task) {
    return <div className="flex items-center justify-center min-h-screen">Redirecting...</div>;
  }

  return (
    <div className="container mx-auto py-10">
      <AnnotationEditor
        task={task}
        onSubmit={handleAnnotationSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}