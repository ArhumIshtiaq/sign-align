// src/app/admin/upload/page.tsx (Fully updated with Sonner)
'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from 'sonner'; // <-- Direct import from sonner
import { storage } from '@/lib/firebase';
import { ref, uploadBytes } from 'firebase/storage';

export default function AdminUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  // We no longer need the isLoading state, toast.promise handles it!

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      // Simple error toast
      toast.error("No file selected", {
        description: "Please choose a CSV or JSON file to upload.",
      });
      return;
    }

    const uploadPromise = () => new Promise(async (resolve, reject) => {
        try {
            const storageRef = ref(storage, `uploads/${Date.now()}-${file.name}`);
            await uploadBytes(storageRef, file);
            setFile(null); // Clear the input on success
            resolve("File uploaded successfully.");
        } catch (error) {
            console.error("Upload failed:", error);
            reject("Upload failed. Please try again.");
        }
    });

    // Use toast.promise to handle the entire async flow
    toast.promise(uploadPromise, {
      loading: 'Uploading file...',
      success: (message) => `${message} It is now being processed.`,
      error: (errorMessage) => errorMessage,
    });
  };

  return (
    <div className="container mx-auto py-10">
      <Card className="max-w-xl mx-auto">
        <CardHeader>
          <CardTitle>Upload Sentences</CardTitle>
          <CardDescription>
            Upload a CSV file with a single column named &quot;text&quot;. Each row should be a new sentence.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <Input id="file-upload" type="file" accept=".csv" onChange={handleFileChange} />
            <Button onClick={handleUpload} disabled={!file}>
              Upload and Process
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}