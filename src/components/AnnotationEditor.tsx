// src/components/AnnotationEditor.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { toast } from 'sonner';

// --- Define the props the component will accept ---
interface Task {
  id: string;
  text: string;
}

interface AnnotationEditorProps {
  task: Task;
  // A function passed from the parent to handle the actual submission logic
  onSubmit: (glossTokens: string[]) => void;
  isSubmitting: boolean;
}

// A hardcoded list for the quick insert bar. In a real app,
// this could be fetched from the 'project_tokens' collection in Firestore.
const FREQUENT_TOKENS = [
  'ME', 'YOU', 'HE/SHE/IT', 'WE', 'THEY',
  'HOME', 'SCHOOL', 'WORK', 'MARKET', 'HOSPITAL',
  'WHAT', 'WHEN', 'WHERE', 'WHO', 'WHY', 'HOW',
  'YES', 'NO', 'GOOD', 'BAD', 'FINISH',
];

export function AnnotationEditor({ task, onSubmit, isSubmitting }: AnnotationEditorProps) {
  const [gloss, setGloss] = useState('');

  const handleQuickInsert = (token: string) => {
    // Appends the token to the current gloss text with a space
    setGloss(prev => (prev + ' ' + token).trim());
  };

  const handleSubmitClick = () => {
    // 1. Basic client-side validation
    if (gloss.trim() === '') {
      toast.error("Input is empty", {
        description: "Please provide a PSL gloss before submitting.",
      });
      return;
    }

    // 2. Prepare the data: convert the string to an array of uppercase tokens
    const glossTokens = gloss.trim().toUpperCase().split(/\s+/);

    // 3. Call the parent's onSubmit function with the prepared data
    onSubmit(glossTokens);
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>Annotate the Sentence</CardTitle>
        <CardDescription>
          Provide the PSL gloss for the English sentence below. Use uppercase tokens separated by spaces.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Display the English Sentence */}
        <div className="mb-6 p-4 bg-muted rounded-md border">
          <p className="text-lg font-semibold text-foreground">{task.text}</p>
        </div>

        {/* Quick Insert Bar */}
        <div className="mb-4">
          <p className="text-sm font-medium text-muted-foreground mb-2">Quick Insert</p>
          <div className="flex flex-wrap gap-2">
            {FREQUENT_TOKENS.map((token) => (
              <Button
                key={token}
                variant="outline"
                size="sm"
                onClick={() => handleQuickInsert(token)}
                disabled={isSubmitting}
              >
                {token}
              </Button>
            ))}
          </div>
        </div>

        {/* Gloss Input Textarea */}
        <Textarea
          placeholder="e.g. ME GO HOME NOW"
          className="min-h-[150px] text-lg resize-y"
          value={gloss}
          onChange={(e) => setGloss(e.target.value)}
          disabled={isSubmitting}
        />
      </CardContent>
      <CardFooter>
        <Button onClick={handleSubmitClick} disabled={isSubmitting} className="w-full sm:w-auto">
          {isSubmitting ? "Submitting..." : "Submit Annotation"}
        </Button>
      </CardFooter>
    </Card>
  );
}