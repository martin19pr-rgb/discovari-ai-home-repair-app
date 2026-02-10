import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ApiTestPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [newJob, setNewJob] = useState({
    title: '',
    description: '',
    scheduled_date: '',
    scheduled_time: '',
    estimated_duration: '',
    price: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch jobs on component mount
  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('sb-access-token');
      const response = await fetch('/api/jobs', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch jobs');
      }
      
      const data = await response.json();
      setJobs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const token = localStorage.getItem('sb-access-token');
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...newJob,
          address: {
            street: '123 Test St',
            city: 'Test City',
            state: 'TS',
            zip: '12345'
          },
          price: parseFloat(newJob.price),
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create job');
      }
      
      const createdJob = await response.json();
      setJobs([createdJob, ...jobs]);
      setNewJob({
        title: '',
        description: '',
        scheduled_date: '',
        scheduled_time: '',
        estimated_duration: '',
        price: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error creating job:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewJob(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">API Test Page</h1>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Create New Job</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateJob} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <Input
                  name="title"
                  value={newJob.title}
                  onChange={handleInputChange}
                  placeholder="Job title"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Scheduled Date</label>
                <Input
                  type="date"
                  name="scheduled_date"
                  value={newJob.scheduled_date}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Scheduled Time</label>
                <Input
                  type="time"
                  name="scheduled_time"
                  value={newJob.scheduled_time}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estimated Duration (hours)</label>
                <Input
                  type="number"
                  name="estimated_duration"
                  value={newJob.estimated_duration}
                  onChange={handleInputChange}
                  placeholder="e.g., 2.5"
                  step="0.5"
                  min="0.5"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Price ($)</label>
                <Input
                  type="number"
                  name="price"
                  value={newJob.price}
                  onChange={handleInputChange}
                  placeholder="e.g., 150.00"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                name="description"
                value={newJob.description}
                onChange={handleInputChange}
                className="w-full p-2 border rounded"
                rows={3}
                placeholder="Job description"
                required
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Job'}
            </Button>
          </form>
          {error && <p className="mt-2 text-red-500">{error}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Jobs List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && !jobs.length ? (
            <p>Loading jobs...</p>
          ) : jobs.length === 0 ? (
            <p>No jobs found. Create your first job above.</p>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => (
                <div key={job.id} className="p-4 border rounded">
                  <h3 className="font-semibold">{job.title}</h3>
                  <p className="text-sm text-gray-600">{job.description}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-sm text-gray-500">
                    <span>Status: {job.status}</span>
                    <span>•</span>
                    <span>Date: {new Date(job.scheduled_date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>Price: ${job.price?.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
