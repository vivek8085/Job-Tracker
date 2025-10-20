export interface JobDetails {
  jobTitle: string;
  jobDescription: string;
  lastDateToApply: string;
  syllabus: string;
  examDate: string;
  examFees: string;
  educationQualifications: string;
  status: 'Active' | 'Expired' | 'Not specified';
  sourceUrl?: string;
  sourceTitle?: string;
}
