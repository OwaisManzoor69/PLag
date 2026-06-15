import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, File, FileText, Trash2, ArrowRight, Eye, Download, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  // Admin view states
  const [viewMode, setViewMode] = useState('student');
  const [templates, setTemplates] = useState([]);
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [adminReports, setAdminReports] = useState([]);
  const [isTemplateUploading, setIsTemplateUploading] = useState(false);
  const [templateFile, setTemplateFile] = useState(null);
  const [templateTitle, setTemplateTitle] = useState('');

  useEffect(() => {
    const mode = localStorage.getItem('view_mode') || 'student';
    setViewMode(mode);
    if (mode === 'admin') {
      fetchAdminData();
    } else {
      fetchReports();
    }
  }, []);

  const fetchAdminData = async () => {
    setIsLoading(true);
    setError('');
    try {
      const repRes = await api.get('admin/reports/');
      setAdminReports(repRes.data);
      
      const tempRes = await api.get('templates/');
      setTemplates(tempRes.data);
      
      const active = tempRes.data.find(t => t.is_active);
      setActiveTemplate(active || null);
    } catch (err) {
      setError('Failed to load admin data. Ensure your backend server is running and you have access.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTemplateUpload = async (e) => {
    e.preventDefault();
    if (!templateFile) {
      setError("Please select a template file first.");
      return;
    }
    
    setIsTemplateUploading(true);
    setError('');
    
    const formData = new FormData();
    formData.append('file', templateFile);
    formData.append('title', templateTitle || templateFile.name);
    
    try {
      const res = await api.post('templates/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.status === 201) {
        setTemplateFile(null);
        setTemplateTitle('');
        // Reset the file input element manually
        e.target.reset();
        await fetchAdminData();
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to upload layout template.");
    } finally {
      setIsTemplateUploading(false);
    }
  };

  const handleTemplateDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this template?")) return;
    try {
      await api.delete(`templates/${id}/`);
      await fetchAdminData();
    } catch (err) {
      setError("Failed to delete template.");
    }
  };

  const getComplianceStatus = (score) => {
    if (score >= 90) return { label: 'Excellent', color: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' };
    if (score >= 75) return { label: 'Good', color: 'bg-blue-500/10 text-blue-500 border border-blue-500/20' };
    if (score >= 50) return { label: 'Needs Improvement', color: 'bg-amber-500/10 text-amber-500 border border-amber-500/20' };
    return { label: 'Non-Compliant', color: 'bg-rose-500/10 text-rose-500 border border-rose-500/20' };
  };


  const fetchReports = async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await api.get('reports/');
      setReports(response.data);
    } catch (err) {
      setError('Failed to fetch previous analysis reports. Please check your backend connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndUpload(e.target.files[0]);
    }
  };

  const validateAndUpload = (file) => {
    setError('');
    const validTypes = ['.pdf', '.docx', '.doc', '.txt'];
    const extension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!validTypes.includes(extension)) {
      setError(`Unsupported format. Please upload files in ${validTypes.join(', ')} formats.`);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size exceeds 10MB. Please upload smaller files.");
      return;
    }

    uploadFile(file);
  };

  const uploadFile = async (file) => {
    setIsUploading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('reports/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });

      if (response.status === 201) {
        // Automatically redirect to the analysis detail page
        navigate(`/result/${response.data.id}`);
      }
    } catch (err) {
      if (!err.response) {
        setError('Cannot connect to the backend server. Please ensure the Django server is running on port 8000.');
      } else {
        setError(err.response?.data?.error || `Upload failed (HTTP ${err.response.status}). Ensure the file contains readable text.`);
      }
      setIsUploading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this report?")) return;
    
    try {
      await api.delete(`reports/${id}/`);
      setReports(reports.filter(r => r.id !== id));
    } catch (err) {
      setError('Failed to delete report.');
    }
  };

  const handleDownload = async (id, filename, e) => {
    e.stopPropagation();
    try {
      const response = await api.get(`reports/${id}/download/`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analysis_report_${filename.replace(/\.[^/.]+$/, "")}.txt`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      setError('Failed to download report.');
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-dark-950 dark:text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 flex flex-col gap-10">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {viewMode === 'admin' ? 'Admin Compliance Portal' : 'Document Dashboard'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {viewMode === 'admin' 
                ? 'Configure compliance rules templates and audit all student submissions.' 
                : 'Upload files to run Plagiarism, AI detection, and Formatting Compliance checks.'
              }
            </p>
          </div>
          <button 
            onClick={viewMode === 'admin' ? fetchAdminData : fetchReports}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-white dark:bg-dark-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Records</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {viewMode === 'admin' ? (
          <div className="flex flex-col gap-10">
            {/* Template Management Card */}
            <div className="bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-8 rounded-3xl shadow-sm flex flex-col lg:flex-row gap-8">
              {/* Active Template Status */}
              <div className="flex-1 flex flex-col gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-850 dark:text-slate-100">
                    Active Standards Template
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    The active document template defines the structure and style checklist for student uploads.
                  </p>
                </div>

                <div className="bg-slate-50 dark:bg-dark-950/40 border border-slate-200/40 dark:border-slate-800/80 p-6 rounded-2xl flex flex-col gap-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Standard</span>
                  {activeTemplate ? (
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-brand-500/10 text-brand-500 rounded-xl border border-brand-500/10">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="font-extrabold text-sm block text-slate-850 dark:text-slate-200">
                            {activeTemplate.title}
                          </span>
                          <span className="text-[10px] text-slate-450 dark:text-slate-400 block mt-0.5">
                            Uploaded: {new Date(activeTemplate.upload_date).toLocaleDateString()} • {activeTemplate.filename}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleTemplateDelete(activeTemplate.id)}
                        className="p-2 bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/10 hover:border-rose-500/20 text-rose-500 rounded-xl transition-all cursor-pointer"
                        title="Delete Template"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-dark-900/20">
                      <span className="text-xs font-semibold text-slate-550 block">No Active Standard Template</span>
                      <span className="text-[10px] text-slate-450 block mt-1">Upload a style sheet below to activate validation checking.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Upload Template Form */}
              <div className="w-full lg:w-[400px] flex flex-col gap-4 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-850 pt-6 lg:pt-0 lg:pl-8">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Upload New Standard</h3>
                <form onSubmit={handleTemplateUpload} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider">Template Label</label>
                    <input
                      type="text"
                      placeholder="e.g. Standard Thesis Template"
                      value={templateTitle}
                      onChange={(e) => setTemplateTitle(e.target.value)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-950 text-xs focus:ring-1 focus:ring-brand-500 outline-none text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider">Layout Document File</label>
                    <input
                      type="file"
                      accept=".docx,.pdf"
                      onChange={(e) => setTemplateFile(e.target.files[0])}
                      className="text-xs file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-500/10 file:text-brand-500 hover:file:bg-brand-500/20 file:cursor-pointer text-slate-500 dark:text-slate-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isTemplateUploading || !templateFile}
                    className="w-full py-2.5 bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isTemplateUploading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Parsing Template...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Activate Template</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Submissions Audit table */}
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-bold tracking-tight">Student Submissions Audit</h2>

              {isLoading ? (
                <div className="p-20 text-center flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                  <span className="text-xs text-slate-500">Loading audits list...</span>
                </div>
              ) : adminReports.length === 0 ? (
                <div className="border border-slate-200 dark:border-slate-900 rounded-3xl bg-white dark:bg-dark-900 p-16 text-center">
                  <File className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
                  <h3 className="text-base font-bold text-slate-605 dark:text-slate-400">No student scans found</h3>
                  <p className="text-xs text-slate-450 mt-1">No reports have been submitted for evaluation yet.</p>
                </div>
              ) : (
                <div className="border border-slate-200/60 dark:border-slate-800/80 rounded-3xl bg-white dark:bg-dark-900 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-850 text-xs font-semibold text-slate-400 uppercase bg-slate-50/50 dark:bg-dark-850/50">
                          <th className="px-6 py-4">Student Name</th>
                          <th className="px-6 py-4">Document Title</th>
                          <th className="px-6 py-4">Submission Date</th>
                          <th className="px-6 py-4 text-center">Plag %</th>
                          <th className="px-6 py-4 text-center">AI %</th>
                          <th className="px-6 py-4 text-center">Compliance %</th>
                          <th className="px-6 py-4 text-center">Compliance Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs">
                        {adminReports.map((rep) => {
                          const res = rep.analysis_result || {};
                          const comp = rep.compliance_result || {};
                          const plagPercent = res.plagiarism_percentage ?? 0;
                          const aiPercent = res.ai_percentage ?? 0;
                          const compPercent = comp.compliance_percentage ?? 100;
                          const statusInfo = getComplianceStatus(compPercent);

                          return (
                            <tr
                              key={rep.id}
                              onClick={() => navigate(`/result/${rep.id}`)}
                              className="hover:bg-slate-50/50 dark:hover:bg-dark-850/30 transition-colors cursor-pointer group"
                            >
                              <td className="px-6 py-4.5 font-extrabold text-slate-700 dark:text-slate-300">
                                {rep.user_name || "Jane Doe"}
                              </td>
                              <td className="px-6 py-4.5 font-bold flex items-center gap-2.5 max-w-xs truncate text-slate-800 dark:text-slate-200">
                                <FileText className="w-4 h-4 text-slate-450 group-hover:text-brand-500 transition-colors shrink-0" />
                                <span className="truncate">{rep.filename}</span>
                              </td>
                              <td className="px-6 py-4.5 text-slate-500">
                                {new Date(rep.upload_date).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4.5 text-center font-bold text-rose-500">
                                {plagPercent}%
                              </td>
                              <td className="px-6 py-4.5 text-center font-bold text-amber-500">
                                {aiPercent}%
                              </td>
                              <td className="px-6 py-4.5 text-center font-black text-indigo-500 dark:text-indigo-400">
                                {compPercent}%
                              </td>
                              <td className="px-6 py-4.5 text-center">
                                <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${statusInfo.color}`}>
                                  {statusInfo.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          // Student View
          <>
            {/* Upload Container */}
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => !isUploading && fileInputRef.current.click()}
              className={`relative border-2 border-dashed rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-200 ${
                dragActive 
                  ? 'border-brand-500 bg-brand-500/5 glow-indigo' 
                  : 'border-slate-300 dark:border-slate-800 bg-white dark:bg-dark-900 hover:border-brand-400 dark:hover:border-brand-500/40 hover:bg-slate-50/50 dark:hover:bg-dark-850/50 shadow-sm'
              } ${isUploading ? 'opacity-80 cursor-default' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileChange}
                accept=".pdf,.docx,.doc,.txt"
                disabled={isUploading}
              />

              {isUploading ? (
                <div className="w-full max-w-md flex flex-col items-center gap-4">
                  <Loader2 className="w-10 h-10 text-brand-500 animate-spin" />
                  <div className="w-full">
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                      <span>Uploading and Analyzing text...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-dark-950 rounded-full overflow-hidden border border-slate-200/50 dark:border-slate-800">
                      <div 
                        className="h-full bg-gradient-to-r from-brand-500 to-indigo-500 transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Please wait. This process parses raw text, measures cosine profiles, and computes lexical stylometry.
                  </p>
                </div>
              ) : (
                <>
                  <div className="p-4.5 rounded-2xl bg-brand-500/10 text-brand-500 border border-brand-500/10">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-lg font-bold">Drag and drop file here</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      or click to select from your device
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                    {['.PDF', '.DOCX', '.DOC', '.TXT'].map(ext => (
                      <span key={ext} className="px-2.5 py-1 text-[10px] font-bold tracking-wider rounded bg-slate-100 dark:bg-dark-950 border border-slate-200/50 dark:border-slate-800/80 text-slate-500 dark:text-slate-400">
                        {ext}
                      </span>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Maximum file size support is 10 Megabytes.
                  </p>
                </>
              )}
            </div>

            {/* Previous Reports Table */}
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-bold tracking-tight">Recent Scans</h2>

              {isLoading ? (
                <div className="p-20 text-center flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                  <span className="text-xs text-slate-500">Loading analysis reports...</span>
                </div>
              ) : reports.length === 0 ? (
                <div className="border border-slate-200 dark:border-slate-900 rounded-3xl bg-white dark:bg-dark-900 p-16 text-center">
                  <File className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
                  <h3 className="text-base font-bold text-slate-650 dark:text-slate-450">No scans found</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    You haven't uploaded any reports yet. Drag a file into the upload box above to begin.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200/60 dark:border-slate-800/80 rounded-3xl bg-white dark:bg-dark-900 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-850 text-xs font-semibold text-slate-400 uppercase bg-slate-50/50 dark:bg-dark-850/50">
                          <th className="px-6 py-4">Document Title</th>
                          <th className="px-6 py-4">Scan Date</th>
                          <th className="px-6 py-4 text-center">Plagiarism %</th>
                          <th className="px-6 py-4 text-center">AI Content %</th>
                          <th className="px-6 py-4 text-center">Similarity Index</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs">
                        {reports.map((report) => {
                          const res = report.analysis_result || {};
                          const plagPercent = res.plagiarism_percentage ?? 0;
                          const aiPercent = res.ai_percentage ?? 0;
                          const simScore = res.similarity_score ?? 0;

                          return (
                            <tr 
                              key={report.id}
                              onClick={() => navigate(`/result/${report.id}`)}
                              className="hover:bg-slate-50/50 dark:hover:bg-dark-850/30 transition-colors cursor-pointer group"
                            >
                              <td className="px-6 py-4.5 font-bold flex items-center gap-2.5 max-w-xs truncate text-slate-800 dark:text-slate-200">
                                <FileText className="w-4 h-4 text-slate-400 group-hover:text-brand-500 transition-colors shrink-0" />
                                <span className="truncate">{report.filename}</span>
                              </td>
                              <td className="px-6 py-4.5 text-slate-500">
                                {new Date(report.upload_date).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4.5 text-center">
                                <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                                  plagPercent > 50 
                                    ? 'bg-rose-500/10 text-rose-500' 
                                    : plagPercent > 20 
                                      ? 'bg-amber-500/10 text-amber-500' 
                                      : 'bg-emerald-500/10 text-emerald-500'
                                }`}>
                                  {plagPercent}%
                                </span>
                              </td>
                              <td className="px-6 py-4.5 text-center">
                                <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                                  aiPercent > 60 
                                    ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' 
                                    : 'bg-slate-100 dark:bg-dark-950 text-slate-650 dark:text-slate-300'
                                }`}>
                                  {aiPercent}%
                                </span>
                              </td>
                              <td className="px-6 py-4.5 text-center font-semibold text-slate-600 dark:text-slate-450">
                                {simScore.toFixed(3)}
                              </td>
                              <td className="px-6 py-4.5 text-right flex items-center justify-end gap-2.5">
                                <button
                                  onClick={(e) => { e.stopPropagation(); navigate(`/result/${report.id}`); }}
                                  className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 dark:bg-dark-950 dark:hover:bg-dark-850 border border-slate-200/50 dark:border-slate-800 text-slate-500 dark:text-slate-350 cursor-pointer"
                                  title="View detailed dashboard"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={(e) => handleDownload(report.id, report.filename, e)}
                                  className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 dark:bg-dark-950 dark:hover:bg-dark-850 border border-slate-200/50 dark:border-slate-800 text-slate-500 dark:text-slate-350 cursor-pointer"
                                  title="Download TXT Report"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={(e) => handleDelete(report.id, e)}
                                  className="p-1.5 rounded bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/10 text-rose-500 cursor-pointer"
                                  title="Delete Scan"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
