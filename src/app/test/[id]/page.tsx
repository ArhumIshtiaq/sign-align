// src/app/test/[id]/page.tsx
'use client';

// This is the simplest possible dynamic client page.
export default function MinimalTestPage({ params }: { params: { id: string } }) {
  return (
    <div>
      <h1>Test Page</h1>
      <p>The ID from the URL is: {params.id}</p>
    </div>
  );
}