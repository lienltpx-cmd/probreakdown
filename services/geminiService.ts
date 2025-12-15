import { ProcessWBS, ProcessTier } from "../types";

export const generateWBS = async (prompt: string, tier: ProcessTier): Promise<ProcessWBS> => {
  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt, tier }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API Error: ${response.statusText}`);
    }

    const data = await response.json();
    return data as ProcessWBS;
  } catch (error) {
    console.error("Failed to generate WBS:", error);
    throw error;
  }
};
