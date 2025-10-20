import { GoogleGenAI } from "@google/genai";
import { JobDetails } from '../types';

export const fetchJobDetails = async (jobQuery: string): Promise<JobDetails> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    You are an expert job information extraction AI. Your task is to use Google Search to find the most up-to-date information for the provided job query and extract specific details.
    The user has provided the following query: "${jobQuery}".

    Find the official job posting or notification. From that source, extract the following information:
    - jobTitle: The official, concise title of the job.
    - jobDescription: A brief summary of the job role and responsibilities. State "Not specified" if not found.
    - lastDateToApply: The application deadline. State "Not specified" if not found.
    - syllabus: A brief summary or a direct link to the syllabus. State "Not specified" if not found.
    - examDate: The date of the examination. State "Not specified" if not found.
    - examFees: The required examination fees. State "Not specified" if not found.
    - educationQualifications: The required education qualifications. Specifically check if final year students are eligible (e.g., "Final year CSE B.E student eligible or not"). Summarize the findings. State "Not specified" if not found.
    - status: Determine if the job is 'Active' or 'Expired' based on the 'lastDateToApply'. If the date is in the future, it is 'Active'. If it is in the past, it is 'Expired'. If no date is found, state 'Not specified'.

    Return ONLY a single valid JSON object with the extracted data. Do not include any introductory text, markdown formatting (like \`\`\`json), or any extra explanations. The output must be parsable by JSON.parse().
    The JSON object should have the following structure:
    {
      "jobTitle": "string",
      "jobDescription": "string",
      "lastDateToApply": "string",
      "syllabus": "string",
      "examDate": "string",
      "examFees": "string",
      "educationQualifications": "string",
      "status": "Active"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{googleSearch: {}}],
      },
    });
    
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const source = groundingChunks && groundingChunks.length > 0 && groundingChunks[0].web ? groundingChunks[0].web : null;

    let jsonText = response.text.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.substring(7, jsonText.length - 3).trim();
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.substring(3, jsonText.length - 3).trim();
    }

    const jobData = JSON.parse(jsonText) as Omit<JobDetails, 'sourceUrl' | 'sourceTitle'>;
    
    return {
      ...jobData,
      sourceUrl: source?.uri,
      sourceTitle: source?.title,
    };

  } catch (error) {
    console.error("Error fetching job details from Gemini API:", error);
    let rawResponse = '';
    if(error && typeof error === 'object' && 'response' in error) {
      const errorWithResponse = error as { response: { text: string } };
      rawResponse = errorWithResponse.response?.text;
    }
    console.error("Gemini raw response text:", rawResponse);
    throw new Error("Failed to extract job information. The AI couldn't find or parse the details. Please try a different query.");
  }
};

export const findNewRelatedJob = async (existingJobs: JobDetails[]): Promise<JobDetails | null> => {
  if (!process.env.API_KEY || existingJobs.length === 0) {
    return null;
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const existingJobTitles = existingJobs.map(job => job.jobTitle).join(', ');

  const prompt = `
    You are an expert job discovery AI. Based on the following job titles I am tracking: "${existingJobTitles}".
    Use Google Search to find ONE new and different job posting that is relevant to these roles. The job should have been posted recently (within the last week).
    Do not return any of the jobs I am already tracking.
    
    If you find a new job, extract its details in the exact same JSON format as below.
    If you cannot find any new, relevant, and recent jobs, you MUST return the string "null".
    
    The JSON object should have the following structure:
    {
      "jobTitle": "string",
      "jobDescription": "string",
      "lastDateToApply": "string",
      "syllabus": "string",
      "examDate": "string",
      "examFees": "string",
      "educationQualifications": "string",
      "status": "Active"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{googleSearch: {}}],
      },
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const source = groundingChunks && groundingChunks.length > 0 && groundingChunks[0].web ? groundingChunks[0].web : null;

    let jsonText = response.text.trim();

    if (jsonText === 'null' || jsonText === '""' || jsonText === '{}') {
        return null;
    }

    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.substring(7, jsonText.length - 3).trim();
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.substring(3, jsonText.length - 3).trim();
    }
    
    const jobData = JSON.parse(jsonText) as Omit<JobDetails, 'sourceUrl' | 'sourceTitle'>;

    // Basic validation to ensure we got a real job object
    if (!jobData.jobTitle) {
        return null;
    }
    
    return {
      ...jobData,
      sourceUrl: source?.uri,
      sourceTitle: source?.title,
    };

  } catch (error) {
    console.error("Error finding new related job:", error);
    // If parsing fails or any other error occurs, assume no new job was found.
    return null;
  }
};
