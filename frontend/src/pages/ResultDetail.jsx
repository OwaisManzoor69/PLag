import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Download, Printer, Search, Filter, ShieldAlert, Cpu, Check, FileText, ChevronLeft, ChevronRight, HelpCircle, Loader2, CheckSquare, ListTodo, FileSpreadsheet } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../services/api';

export default function ResultDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Highlight Toggles
  const [showPlagHighlights, setShowPlagHighlights] = useState(true);
  const [showAIHighlights, setShowAIHighlights] = useState(true);
  const [showHumanHighlights, setShowHumanHighlights] = useState(false);

  // Table State (Matched Sources)
  const [sources, setSources] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;

  useEffect(() => {
    fetchReportDetails();
  }, [id]);

  const fetchReportDetails = async () => {
    setIsLoading(true);
    setError('');
    try {
      // 1. Fetch Report details
      const repResponse = await api.get(`reports/${id}/`);
      setReport(repResponse.data);
      
      // 2. Fetch matched sources
      const sourcesResponse = await api.get(`reports/${id}/sources/`);
      setSources(sourcesResponse.data);
    } catch (err) {
      setError('Failed to load analysis details. Ensure backend server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!report) return;
    try {
      const response = await api.get(`reports/${id}/download/`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analysis_report_${report.filename.replace(/\.[^/.]+$/, "")}.txt`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      setError('Failed to download report text.');
    }
  };

  // Helper for Circular Progress Rings
  const CircularProgress = ({ percentage, colorClass, size = 120, strokeWidth = 10, title, icon }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percentage / 100) * circumference;

    return (
      <div className="flex flex-col items-center gap-3 bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-5 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
        <span className="text-xs font-semibold text-slate-500">{title}</span>
        <div className="relative" style={{ width: size, height: size }}>
          <svg className="w-full h-full transform -rotate-90" viewBox={`0 0 ${size} ${size}`}>
            {/* Background circle */}
            <circle
              className="text-slate-100 dark:text-dark-950"
              strokeWidth={strokeWidth}
              stroke="currentColor"
              fill="transparent"
              r={radius}
              cx={size / 2}
              cy={size / 2}
            />
            {/* Progress circle */}
            <circle
              className={`transition-all duration-500 ease-out ${colorClass}`}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
              r={radius}
              cx={size / 2}
              cy={size / 2}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {icon}
            <span className="text-xl font-extrabold tracking-tight">{percentage}%</span>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-dark-950 dark:text-slate-100">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-10 h-10 text-brand-500 animate-spin" />
          <span className="text-xs text-slate-500">Retrieving diagnostic data...</span>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-dark-950 dark:text-slate-100">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6">
          <div className="p-4 rounded-full bg-rose-500/10 text-rose-500">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold">Analysis Record Not Found</h2>
          <p className="text-xs text-slate-400 max-w-sm text-center">
            {error || "We couldn't retrieve details for this report ID."}
          </p>
          <Link to="/dashboard" className="px-5 py-2.5 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500">
            Back to Dashboard
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const analysis = report.analysis_result || {};
  const plagPercentage = analysis.plagiarism_percentage ?? 0;
  const aiPercentage = analysis.ai_percentage ?? 0;
  const humanPercentage = analysis.human_percentage ?? 100;
  const similarityScore = analysis.similarity_score ?? 0;
  const sentenceAnalysis = analysis.sentence_analysis || [];

  const complianceResult = report.compliance_result || {};
  const compliancePercentage = complianceResult.compliance_percentage ?? 100;
  const complianceDetails = complianceResult.details || {};

  // Filter & Search similar sources
  const filteredSources = sources.filter(src => {
    const matchesSearch = src.source_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || src.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredSources.length / itemsPerPage);
  const paginatedSources = filteredSources.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Generate density metrics data for Recharts (split document into 5 parts to show density trends)
  const segmentsCount = 5;
  const segmentSize = Math.max(1, Math.ceil(sentenceAnalysis.length / segmentsCount));
  const graphData = Array.from({ length: segmentsCount }).map((_, idx) => {
    const start = idx * segmentSize;
    const end = Math.min(sentenceAnalysis.length, start + segmentSize);
    const subList = sentenceAnalysis.slice(start, end);
    
    let plagCount = 0;
    let aiCount = 0;
    
    subList.forEach(s => {
      if (s.is_plagiarized) plagCount++;
      if (s.is_ai) aiCount++;
    });

    const percentPlag = subList.length > 0 ? (plagCount / subList.length) * 100 : 0;
    const percentAI = subList.length > 0 ? (aiCount / subList.length) * 100 : 0;

    return {
      name: `Part ${idx + 1}`,
      'Plagiarism %': Math.round(percentPlag),
      'AI %': Math.round(percentAI),
    };
  });

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-dark-950 dark:text-slate-100 print-container">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 flex flex-col gap-10">
        
        {/* Navigation / Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/50 dark:border-slate-800/80 pb-6 no-print">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/dashboard')}
              className="p-2 rounded-xl bg-white dark:bg-dark-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-dark-850 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-2xl font-bold truncate max-w-md">{report.filename}</h1>
              <p className="text-[10px] text-slate-500">
                Uploaded on {new Date(report.upload_date).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-dark-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-dark-850 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Report</span>
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl text-white bg-brand-600 hover:bg-brand-500 transition-colors shadow-md hover:shadow-brand-500/20 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print PDF</span>
            </button>
          </div>
        </div>

        {/* Printable Header */}
        <div className="hidden print:block border-b-2 border-slate-300 pb-4 mb-4">
          <h1 className="text-3xl font-extrabold">FYDP REPORT PORTAL</h1>
          <p className="text-sm text-slate-500 mt-1">Document authenticity audit summary</p>
          <div className="grid grid-cols-2 gap-4 text-xs mt-3">
            <div><strong>File Name:</strong> {report.filename}</div>
            <div><strong>Date:</strong> {new Date(report.upload_date).toLocaleString()}</div>
            <div><strong>User:</strong> {report.user_name || "Authorized Student"}</div>
            <div><strong>Verification Score:</strong> Plagiarism: {plagPercentage}%, AI: {aiPercentage}%, Compliance: {compliancePercentage}%</div>
          </div>
        </div>

        {/* Diagnostic Circular Dashboard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          <CircularProgress 
            title="Plagiarism Score" 
            percentage={plagPercentage} 
            colorClass="text-rose-500" 
            icon={<ShieldAlert className="w-5 h-5 text-rose-500 mb-0.5 fill-rose-500/10" />}
          />
          <CircularProgress 
            title="AI Content Score" 
            percentage={aiPercentage} 
            colorClass="text-amber-500" 
            icon={<Cpu className="w-5 h-5 text-amber-500 mb-0.5" />}
          />
          <CircularProgress 
            title="Formatting Compliance" 
            percentage={compliancePercentage} 
            colorClass="text-indigo-500" 
            icon={<CheckSquare className="w-5 h-5 text-indigo-500 mb-0.5" />}
          />
          <CircularProgress 
            title="Human Content Score" 
            percentage={humanPercentage} 
            colorClass="text-emerald-500" 
            icon={<Check className="w-5 h-5 text-emerald-500 mb-0.5" />}
          />
          
          {/* Statistic Card: Similarity Score */}
          <div className="flex flex-col justify-between bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-6 rounded-3xl shadow-sm print-card">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-500">Cosine Similarity Index</span>
              <span className="text-4xl font-black text-slate-700 dark:text-slate-350 tracking-tight">
                {similarityScore.toFixed(4)}
              </span>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
              <span>Matching Matrix</span>
              <span className="font-bold text-slate-700 dark:text-slate-350">
                {plagPercentage > 0 ? "Flagged Overlaps" : "Clear"}
              </span>
            </div>
          </div>
        </div>

        {/* Content Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Document Stats Card */}
          <div className="bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col gap-6 print-card">
            <h2 className="text-base font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-500" />
              <span>Detailed Metrics</span>
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Total Words", val: analysis.word_count },
                { label: "Total Sentences", val: analysis.sentence_count },
                { label: "Total Pages", val: analysis.page_count },
                { label: "Unique Content", val: `${(100 - plagPercentage).toFixed(1)}%` },
                { label: "AI Flagged", val: sentenceAnalysis.filter(s => s.is_ai).length },
                { label: "Human Sentences", val: sentenceAnalysis.filter(s => !s.is_ai).length },
              ].map((stat, idx) => (
                <div key={idx} className="bg-slate-50 dark:bg-dark-950/50 border border-slate-100 dark:border-slate-900 p-3 rounded-2xl">
                  <span className="block text-[10px] text-slate-500 font-medium">{stat.label}</span>
                  <span className="text-base font-bold mt-0.5 block">{stat.val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Graph: Segment Density distribution */}
          <div className="lg:col-span-2 bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col gap-3 print-card no-print">
            <div>
              <h2 className="text-base font-bold">Density Trend</h2>
              <p className="text-[10px] text-slate-500">
                Shows distribution of plagiarism and AI flags across 5 equal parts of the document.
              </p>
            </div>
            <div className="w-full h-48 mt-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graphData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:hidden" />
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" className="hidden dark:block" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      background: '#0f172a', 
                      color: '#fff', 
                      fontSize: '11px',
                      border: 'none'
                    }} 
                  />
                  <Bar dataKey="Plagiarism %" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="AI %" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        {/* Formatting Compliance Audit Section */}
        {complianceResult && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print-card">
            {/* Column 1: Summary & Structural Checks */}
            <div className="bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col gap-5">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 text-slate-800 dark:text-slate-200">
                  <CheckSquare className="w-4 h-4 text-indigo-500" />
                  <span>Structure Validation</span>
                </h3>
                <p className="text-[10px] text-slate-500">Verifying presence of standard academic sections.</p>
              </div>

              {/* Progress Bar for Structure */}
              <div className="bg-slate-50 dark:bg-dark-950/40 p-4.5 rounded-2xl border border-slate-100 dark:border-slate-850">
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span>Structural Integrity</span>
                  <span>{complianceDetails.summary ? `${complianceDetails.summary.passed_checks}/${complianceDetails.summary.total_checks} Passed` : ''}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-dark-950 rounded-full overflow-hidden border border-slate-200/50 dark:border-slate-800">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-brand-500 transition-all duration-500"
                    style={{ width: `${compliancePercentage}%` }}
                  />
                </div>
              </div>

              {/* Checklist */}
              <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-1">
                {complianceDetails.structure?.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-850/50">
                    <span className="font-medium text-slate-600 dark:text-slate-350">{item.name}</span>
                    <span className={`flex items-center gap-1 font-bold ${item.passed ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {item.passed ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Found</span>
                        </>
                      ) : (
                        <>
                          <span className="text-sm font-black">✗</span>
                          <span>Missing</span>
                        </>
                      )}
                    </span>
                  </div>
                ))}
                {(!complianceDetails.structure || complianceDetails.structure.length === 0) && (
                  <p className="text-xs text-slate-400 italic text-center py-10">No structural items checked.</p>
                )}
              </div>
            </div>

            {/* Column 2: Headings Sequence Validation */}
            <div className="bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col gap-5">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 text-slate-800 dark:text-slate-200">
                  <ListTodo className="w-4 h-4 text-indigo-500" />
                  <span>Headings & Order</span>
                </h3>
                <p className="text-[10px] text-slate-500">Checking if sections appear in correct order sequence.</p>
              </div>

              {/* Sequence Order Card */}
              {complianceDetails.section_order && (
                <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
                  complianceDetails.section_order.passed 
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' 
                    : 'bg-rose-500/5 border-rose-500/20 text-rose-600 dark:text-rose-400'
                }`}>
                  <span className="text-lg mt-0.5 leading-none">{complianceDetails.section_order.passed ? '✓' : '✗'}</span>
                  <div>
                    <span className="font-bold block">Sequence Integrity</span>
                    <span className="text-[10px] opacity-90">{complianceDetails.section_order.details}</span>
                  </div>
                </div>
              )}

              {/* Headings Matching List */}
              <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                {complianceDetails.headings?.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-2 bg-slate-50/50 dark:bg-dark-850/40 px-3 rounded-xl border border-slate-100/50 dark:border-slate-850">
                    <span className="font-bold truncate max-w-[180px] text-slate-700 dark:text-slate-350">{item.heading}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.passed ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                      {item.passed ? '✓ Present' : '✗ Missing'}
                    </span>
                  </div>
                ))}
                {(!complianceDetails.headings || complianceDetails.headings.length === 0) && (
                  <p className="text-xs text-slate-400 italic text-center py-10">No specific headings registered.</p>
                )}
              </div>
            </div>

            {/* Column 3: Detailed Formatting Validation */}
            <div className="bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col gap-4">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 text-slate-800 dark:text-slate-200">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
                  <span>Formatting Audit</span>
                </h3>
                <p className="text-[10px] text-slate-500">Comparing font, size, line spacing and margins.</p>
              </div>

              {/* Formatting Grid Table */}
              <div className="flex flex-col gap-3 max-h-96 overflow-y-auto pr-1">
                {complianceDetails.formatting && Object.entries(complianceDetails.formatting).map(([key, value]) => {
                  const labelMap = {
                    font_family: "Font Family",
                    font_size: "Font Size",
                    alignment: "Paragraph Alignment",
                    line_spacing: "Line Spacing",
                    margins: "Page Margins",
                    page_numbering: "Page Numbers"
                  };
                  const label = labelMap[key] || key;
                  
                  return (
                    <div key={key} className="flex flex-col gap-1.5 p-3 rounded-2xl bg-slate-50/50 dark:bg-dark-850/50 border border-slate-100/50 dark:border-slate-850/80">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-350">{label}</span>
                        <span className={`flex items-center gap-0.5 text-[10px] font-bold ${value.passed ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {value.passed ? <Check className="w-3.5 h-3.5" /> : <span className="text-xs font-black">✗</span>}
                          <span>{value.passed ? 'Pass' : 'Fail'}</span>
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500">
                        <div>
                          <span className="block text-[8px] uppercase tracking-wider text-slate-400">Expected</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-250">
                            {typeof value.expected === 'boolean' ? (value.expected ? 'Required' : 'Any') : value.expected}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[8px] uppercase tracking-wider text-slate-400">Actual</span>
                          <span className={`font-semibold ${value.passed ? 'text-slate-800 dark:text-slate-250' : 'text-rose-500 font-bold'}`}>
                            {typeof value.actual === 'boolean' ? (value.actual ? 'Detected' : 'Not Detected') : value.actual}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {!complianceDetails.formatting && (
                  <p className="text-xs text-slate-400 italic text-center py-10">No formatting checks executed.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Highlights Document Viewer */}
        <div className="bg-white dark:bg-dark-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl shadow-sm flex flex-col overflow-hidden print-card">
          <div className="p-6 border-b border-slate-200/50 dark:border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
            <div>
              <h2 className="text-base font-bold">Document Source Viewer</h2>
              <p className="text-[10px] text-slate-500">
                Interactive sentence mapping. Select toggles below to isolate sections.
              </p>
            </div>

            {/* Toggle highlights bar */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setShowPlagHighlights(!showPlagHighlights)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold border flex items-center gap-1.5 cursor-pointer transition-all ${
                  showPlagHighlights 
                    ? 'bg-rose-500/10 text-rose-500 border-rose-500/30 glow-rose' 
                    : 'bg-slate-50 dark:bg-dark-950 border-slate-200 dark:border-slate-800 text-slate-400'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span>Plagiarism</span>
              </button>

              <button
                onClick={() => setShowAIHighlights(!showAIHighlights)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold border flex items-center gap-1.5 cursor-pointer transition-all ${
                  showAIHighlights 
                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' 
                    : 'bg-slate-50 dark:bg-dark-950 border-slate-200 dark:border-slate-800 text-slate-400'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>FYDP Report Portal</span>
              </button>

              <button
                onClick={() => setShowHumanHighlights(!showHumanHighlights)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold border flex items-center gap-1.5 cursor-pointer transition-all ${
                  showHumanHighlights 
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30 glow-emerald' 
                    : 'bg-slate-50 dark:bg-dark-950 border-slate-200 dark:border-slate-800 text-slate-400'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Human Original</span>
              </button>
            </div>
          </div>

          {/* Text Container */}
          <div className="p-8 max-h-96 overflow-y-auto leading-relaxed text-sm bg-slate-50/30 dark:bg-dark-900/30 border-b border-slate-200/50 dark:border-slate-800 print:max-h-full print:overflow-visible">
            {sentenceAnalysis.length === 0 ? (
              <p className="text-slate-400 italic">&copy; {new Date().getFullYear()} FYDP Report Portal. Built for FYP Presentation. All rights reserved.</p>
            ) : (
              <p className="text-justify font-serif text-slate-800 dark:text-slate-200 leading-loose">
                {sentenceAnalysis.map((sent, index) => {
                  let styleClass = "";
                  let tooltip = "Original Human sentence";

                  if (sent.is_plagiarized && showPlagHighlights) {
                    styleClass = "bg-rose-500/15 border-b border-rose-500/30 text-rose-900 dark:text-rose-250 cursor-help print-highlight-plag";
                    tooltip = "Plagiarism match detected";
                  } else if (sent.is_ai && showAIHighlights) {
                    styleClass = "bg-amber-500/15 border-b border-amber-500/30 text-amber-900 dark:text-amber-250 cursor-help print-highlight-ai";
                    tooltip = "Likely machine generated (AI)";
                  } else if (!sent.is_plagiarized && !sent.is_ai && showHumanHighlights) {
                    styleClass = "bg-emerald-500/10 text-emerald-900 dark:text-emerald-300 cursor-help print-highlight-human";
                    tooltip = "Verified Human text";
                  }

                  return (
                    <span 
                      key={index} 
                      className={`inline px-0.5 rounded transition-all duration-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 ${styleClass}`}
                      title={tooltip}
                    >
                      {sent.text}{" "}
                    </span>
                  );
                })}
              </p>
            )}
          </div>

          <div className="px-6 py-4 flex items-center justify-between text-[10px] text-slate-400 no-print bg-slate-50/50 dark:bg-dark-850/50">
            <span className="flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Hover over highlighted blocks in the viewer to check flags.</span>
            </span>
            <span>Total Sentences: {sentenceAnalysis.length}</span>
          </div>
        </div>

        {/* Similar Sources Table */}
        <div className="flex flex-col gap-4 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Similar Sources Matched</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Corpus files matched with Cosine Similarity algorithms.
              </p>
            </div>
            
            {/* Search and Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search source..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-900 text-xs focus:ring-1 focus:ring-brand-500 outline-none text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-900 text-xs focus:ring-1 focus:ring-brand-500 outline-none text-slate-600 dark:text-slate-350 cursor-pointer"
                >
                  <option value="All">All Severity</option>
                  <option value="High Match">High Match</option>
                  <option value="Moderate Match">Moderate Match</option>
                  <option value="Low Match">Low Match</option>
                </select>
              </div>
            </div>
          </div>

          {filteredSources.length === 0 ? (
            <div className="border border-slate-200 dark:border-slate-900 rounded-3xl bg-white dark:bg-dark-900 p-12 text-center text-xs text-slate-500">
              No matching plagiarism sources meet the filters.
            </div>
          ) : (
            <div className="border border-slate-200/60 dark:border-slate-800/80 rounded-3xl bg-white dark:bg-dark-900 overflow-hidden shadow-sm flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-850 text-xs font-semibold text-slate-400 uppercase bg-slate-50/50 dark:bg-dark-850/50">
                      <th className="px-6 py-4">Source Name</th>
                      <th className="px-6 py-4 text-center">Similarity %</th>
                      <th className="px-6 py-4">Matched Content Sample</th>
                      <th className="px-6 py-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs">
                    {paginatedSources.map((source) => (
                      <tr key={source.id} className="hover:bg-slate-50/20 dark:hover:bg-dark-850/10">
                        <td className="px-6 py-4.5 font-bold text-slate-800 dark:text-slate-200">
                          {source.source_name}
                        </td>
                        <td className="px-6 py-4.5 text-center font-bold text-slate-700 dark:text-slate-300">
                          {source.similarity_percentage}%
                        </td>
                        <td className="px-6 py-4.5 text-slate-500 max-w-sm truncate italic">
                          "{source.matched_content}"
                        </td>
                        <td className="px-6 py-4.5 text-center">
                          <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                            source.status === 'High Match' 
                              ? 'bg-rose-500/10 text-rose-500' 
                              : source.status === 'Moderate Match' 
                                ? 'bg-amber-500/10 text-amber-500' 
                                : 'bg-emerald-500/10 text-emerald-500'
                          }`}>
                            {source.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">
                    Showing page {currentPage} of {totalPages} ({filteredSources.length} sources)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="p-1 border border-slate-200 dark:border-slate-800 rounded bg-slate-50 dark:bg-dark-950 text-slate-600 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="p-1 border border-slate-200 dark:border-slate-800 rounded bg-slate-50 dark:bg-dark-950 text-slate-600 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
