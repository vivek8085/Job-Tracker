import React from 'react';
import { JobDetails } from '../types';

type SortKey = 'jobTitle' | 'lastDateToApply';

interface JobsTableProps {
  jobs: JobDetails[];
  requestSort: (key: SortKey) => void;
  sortConfig: { key: SortKey | null; direction: 'ascending' | 'descending' };
}

const SortableHeader: React.FC<{
  label: string;
  sortKey: SortKey;
  requestSort: (key: SortKey) => void;
  sortConfig: { key: SortKey | null; direction: 'ascending' | 'descending' };
}> = ({ label, sortKey, requestSort, sortConfig }) => {
  const isSorted = sortConfig.key === sortKey;
  const directionIcon = isSorted ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : '';

  return (
    <th scope="col" className="px-6 py-3 cursor-pointer" onClick={() => requestSort(sortKey)}>
      <div className="flex items-center">
        {label}
        <span className="ml-2">{directionIcon}</span>
      </div>
    </th>
  );
};


const JobsTable: React.FC<JobsTableProps> = ({ jobs, requestSort, sortConfig }) => {
  if (jobs.length === 0) {
    return (
      <div className="text-center p-8 mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-md w-full max-w-7xl">
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">No jobs match the current filter</h3>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Try selecting a different filter option or track a new job!</p>
      </div>
    );
  }

  const getStatusBadge = (status: JobDetails['status']) => {
    switch (status) {
      case 'Active':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">Active</span>;
      case 'Expired':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">Expired</span>;
      default:
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">N/A</span>;
    }
  };

  return (
    <div className="w-full max-w-7xl mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-300">
            <tr>
              <SortableHeader label="Job Title" sortKey="jobTitle" requestSort={requestSort} sortConfig={sortConfig} />
              <th scope="col" className="px-6 py-3">Status</th>
              <th scope="col" className="px-6 py-3">Job Description</th>
              <SortableHeader label="Last Date to Apply" sortKey="lastDateToApply" requestSort={requestSort} sortConfig={sortConfig} />
              <th scope="col" className="px-6 py-3">Education Qualifications</th>
              <th scope="col" className="px-6 py-3">Exam Date</th>
              <th scope="col" className="px-6 py-3">Exam Fees</th>
              <th scope="col" className="px-6 py-3">Syllabus</th>
              <th scope="col" className="px-6 py-3">Source</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job, index) => (
              <tr key={index} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white">
                  {job.jobTitle}
                </th>
                <td className="px-6 py-4">{getStatusBadge(job.status)}</td>
                <td className="px-6 py-4 min-w-[250px]">{job.jobDescription}</td>
                <td className="px-6 py-4">{job.lastDateToApply}</td>
                <td className="px-6 py-4 min-w-[200px]">{job.educationQualifications}</td>
                <td className="px-6 py-4">{job.examDate}</td>
                <td className="px-6 py-4">{job.examFees}</td>
                <td className="px-6 py-4">
                  {job.syllabus.startsWith('http') ? (
                    <a href={job.syllabus} target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                      View Syllabus
                    </a>
                  ) : (
                    job.syllabus
                  )}
                </td>
                <td className="px-6 py-4 max-w-sm">
                  {job.sourceUrl ? (
                    <a 
                      href={job.sourceUrl} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-indigo-600 dark:text-indigo-400 hover:underline block truncate" 
                      title={job.sourceTitle || job.sourceUrl}
                    >
                      {job.sourceUrl}
                    </a>
                  ) : (
                    'N/A'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default JobsTable;