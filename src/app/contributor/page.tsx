// src/app/contributor/page.tsx (Fully updated with Sonner)
'use client';

import { Button } from "@/components/ui/button";
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useRouter } from "next/navigation";
import { toast } from 'sonner'; // <-- 1. Direct import from sonner
import { useState } from "react";

interface TaskData {
  id: string;
  text: string;
}

export default function ContributorDashboard() {
  const [isFetching, setIsFetching] = useState(false); // For disabling the button
  const router = useRouter();

  const fetchTask = () => {
    setIsFetching(true);

    const taskPromise = () => new Promise<TaskData>(async (resolve, reject) => {
      try {
        const functions = getFunctions();
        const getTask = httpsCallable(functions, 'getTaskForAnnotation');
        const result = await getTask();
        // The result.data is automatically typed if you have a good setup,
        // but casting is safe here.
        const task = result.data as TaskData;
        if (!task || !task.id) {
            // This case handles if the function returns empty without an error
            throw new Error("No task data returned.");
        }
        resolve(task);
        } catch (error: unknown) { 
            console.error("Error fetching task:", error);
            // We can pass the error object directly to the reject function
            // and handle the message there.
            if (error instanceof Error) {
                reject(error.message);
            } else {
                reject("No available tasks found. Please check back later.");
            }
        }
    });

    // 2. Wrap the entire async logic in toast.promise
    toast.promise(taskPromise, {
      loading: 'Finding a task...',
      success: (task) => {
        // The resolved data ('task') is passed to the success handler
        router.push(`/contributor/annotate/${task.id}`);
        return `Task found! Redirecting you now...`;
      },
      error: (errorMessage) => {
        // The rejected message is passed here
        return errorMessage;
      },
      finally: () => {
        // 3. Re-enable the button regardless of the outcome
        setIsFetching(false);
      }
    });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
      <h1 className="text-4xl font-bold mb-4">Ready to Annotate?</h1>
      <p className="text-muted-foreground mb-8 max-w-md">
        Your contributions help build the future of sign language technology.
        Click the button below to get your next task.
      </p>
      <Button size="lg" onClick={fetchTask} disabled={isFetching}>
        {isFetching ? "Finding Task..." : "Get Next Task"}
      </Button>
    </div>
  );
}