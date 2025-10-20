import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { JobDetails } from './types';
import { fetchJobDetails, findNewRelatedJob } from './services/geminiService';
import JobInputForm from './components/JobInputForm';
import JobsTable from './components/JobsTable';

const APP_STORAGE_KEY = 'trackedJobs';
const EMAIL_STORAGE_KEY = 'notificationEmail';

type SortKey = 'jobTitle' | 'lastDateToApply';
type FilterStatus = 'all' | JobDetails['status'];
type ToastType = 'success' | 'info';

const App: React.FC = () => {
  const [jobs, setJobs] = useState<JobDetails[]>(() => {
    try {
      const storedJobs = localStorage.getItem(APP_STORAGE_KEY);
      return storedJobs ? JSON.parse(storedJobs) : [];
    } catch (error) {
      console.error("Failed to parse jobs from localStorage", error);
      return [];
    }
  });

  const [notificationEmail, setNotificationEmail] = useState<string>(
    () => localStorage.getItem(EMAIL_STORAGE_KEY) || ''
  );

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: ToastType} | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey | null; direction: 'ascending' | 'descending' }>({ key: 'lastDateToApply', direction: 'ascending' });
  
  const isInitialMount = useRef(true);
  const prevEmailRef = useRef<string>(localStorage.getItem(EMAIL_STORAGE_KEY) || '');

  const showToast = (message: string, type: ToastType = 'success', duration = 5000) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), duration);
  };

  useEffect(() => {
    try {
      localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(jobs));
    } catch (error)      {
      console.error("Failed to save jobs to localStorage", error);
    }
  }, [jobs]);

  useEffect(() => {
    localStorage.setItem(EMAIL_STORAGE_KEY, notificationEmail);
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (notificationEmail && notificationEmail !== prevEmailRef.current) {
        const message = prevEmailRef.current 
            ? `Email updated. A confirmation has been sent to ${notificationEmail}.`
            : `Welcome! A confirmation email has been sent to ${notificationEmail}.`;
        showToast(message, 'success');
        prevEmailRef.current = notificationEmail;
    } else if (!notificationEmail && prevEmailRef.current) {
        prevEmailRef.current = '';
    }
  }, [notificationEmail]);

  const handleTrackJob = useCallback(async (query: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const jobDetails = await fetchJobDetails(query);
      setJobs(prevJobs => [jobDetails, ...prevJobs]);
      if (notificationEmail) {
        showToast(`Notification for "${jobDetails.jobTitle}" sent to ${notificationEmail}`);
      }
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [notificationEmail]);

  const handleCheckForNewJobs = useCallback(async () => {
    if (jobs.length === 0) {
        showToast("Track at least one job to find related openings.", 'info');
        return;
    }
    setIsChecking(true);
    setError(null);
    try {
        const newJob = await findNewRelatedJob(jobs);
        if (newJob) {
            setJobs(prev => [newJob, ...prev]);
            showToast(`New job found: "${newJob.jobTitle}"! A notification has been sent to your email.`);
        } else {
            showToast("No new related jobs found at this time.", 'info');
        }
    } catch (err: any) {
        setError(err.message || "An error occurred while checking for new jobs.");
    } finally {
        setIsChecking(false);
    }
  }, [jobs, notificationEmail]);

  const requestSort = (key: SortKey) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const sortedAndFilteredJobs = useMemo(() => {
    let sortableItems = [...jobs];
    
    if (filterStatus !== 'all') {
      sortableItems = sortableItems.filter(job => job.status === filterStatus);
    }

    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        const valA = a[sortConfig.key!];
        const valB = b[sortConfig.key!];

        if (valA === 'Not specified') return 1;
        if (valB === 'Not specified') return -1;

        if (sortConfig.key === 'lastDateToApply') {
            const dateA = new Date(valA).getTime();
            const dateB = new Date(valB).getTime();
            if (isNaN(dateA)) return 1;
            if (isNaN(dateB)) return -1;
            if (dateA < dateB) return sortConfig.direction === 'ascending' ? -1 : 1;
            if (dateA > dateB) return sortConfig.direction === 'ascending' ? 1 : -1;
            return 0;
        } else {
            if (valA < valB) return sortConfig.direction === 'ascending' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'ascending' ? 1 : -1;
            return 0;
        }
      });
    }

    return sortableItems;
  }, [jobs, sortConfig, filterStatus]);

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
      <main className="container mx-auto px-4 py-8 flex flex-col items-center">
        <header className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
            JobTrack AI
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
            Your intelligent assistant for tracking job application details.
          </p>
        </header>
        
        <JobInputForm onSubmit={handleTrackJob} isLoading={isLoading} />

        <div className="w-full max-w-2xl mt-6">
            <label htmlFor="email-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email for Notifications
            </label>
            <input
                id="email-input"
                type="email"
                value={notificationEmail}
                onChange={(e) => setNotificationEmail(e.target.value)}
                placeholder="Enter your email to receive notifications"
                className="w-full px-4 py-3 bg-white dark:bg-gray-800 rounded-md shadow-sm border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
        </div>

        {error && (
          <div className="mt-6 p-4 w-full max-w-2xl bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 rounded-lg" role="alert">
            <p><span className="font-bold">Error:</span> {error}</p>
          </div>
        )}

        <div className="w-full max-w-7xl mt-8 flex flex-col sm:flex-row justify-end items-start sm:items-end gap-4">
            <button
                onClick={handleCheckForNewJobs}
                disabled={isChecking || jobs.length === 0}
                className="w-full sm:w-auto flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
                {isChecking ? (
                    <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Checking...
                    </>
                ) : (
                    "Check for New Jobs"
                )}
            </button>
            <div className="w-full sm:w-auto">
                <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Filter by Status
                </label>
                <select 
                    id="status-filter" 
                    value={filterStatus} 
                    onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md bg-white dark:bg-gray-800 dark:border-gray-600"
                >
                    <option value="all">All</option>
                    <option value="Active">Active</option>
                    <option value="Expired">Expired</option>
                </select>
            </div>
        </div>

        <JobsTable jobs={sortedAndFilteredJobs} requestSort={requestSort} sortConfig={sortConfig} />

        <footer className="mt-12 text-center text-gray-500 dark:text-gray-400">
          <p>&copy; {new Date().getFullYear()} JobTrack AI. All rights reserved.</p>
        </footer>

        {toast && (
            <div 
                className={`fixed bottom-5 right-5 text-white py-3 px-6 rounded-lg shadow-xl transition-opacity duration-300 ${toast.type === 'success' ? 'bg-green-600' : 'bg-blue-600'}`} 
                role="status"
            >
                <p>{toast.message}</p>
            </div>
        )}
      </main>
    </div>
  );
};

export default App;
