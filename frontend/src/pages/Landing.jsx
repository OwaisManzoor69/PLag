import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Shield, FileText, Cpu, CheckCircle, BarChart3, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function Landing() {
  const token = localStorage.getItem('access_token');

  // If already logged in, bypass landing page
  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  const features = [
    {
      icon: <FileText className="w-6 h-6 text-indigo-500" />,
      title: "Multi-Format Parsing",
      desc: "Upload reports in PDF, DOC, DOCX, or TXT format. Raw texts are parsed instantly in real-time."
    },
    {
      icon: <Cpu className="w-6 h-6 text-brand-500" />,
      title: "AI Stylometry Engine",
      desc: "Detect ChatGPT, Claude, and Gemini text using linguistic burstiness, perplexity, and lexical distributions."
    },
    {
      icon: <Shield className="w-6 h-6 text-emerald-500" />,
      title: "Cosine Plagiarism Check",
      desc: "Leverages mathematical TF-IDF vector models and Cosine Similarity to find overlaps with reference databases."
    },
    {
      icon: <BarChart3 className="w-6 h-6 text-rose-500" />,
      title: "Visual Reports",
      desc: "Interactive progress charts, word density metrics, and sentence highlighted viewer for visual inspection."
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-dark-950 dark:text-slate-100">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 px-6 text-center">
        {/* Background glow balls */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/10 blur-[120px] rounded-full pointer-events-none -z-10" />
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[300px] bg-indigo-500/10 blur-[90px] rounded-full pointer-events-none -z-10" />

        <div className="max-w-4xl mx-auto flex flex-col items-center gap-6 animate-slide-up">
          <span className="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-brand-500/10 text-brand-500 dark:text-brand-400 border border-brand-500/20">
            Advanced Academic Analytics
          </span>

          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">
            Verify Content Authenticity with{" "}
            <span className="bg-gradient-to-r from-brand-400 via-indigo-500 to-purple-500 bg-clip-text text-transparent">
              FYDP Report Portal
            </span>
          </h1>

          <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl">
            A secure AI generation classifier and plagiarism analysis engine built to preserve academic integrity. Upload papers, trace similarity, and isolate machine text in seconds.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
            <Link
              to="/register"
              className="flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-brand-600 rounded-xl hover:bg-brand-500 transition-all hover:shadow-lg hover:shadow-brand-500/25 cursor-pointer"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Log In
            </Link>
          </div>
        </div>
      </section>

      {/* Metrics Banner */}
      <section className="px-6 py-12 bg-slate-100/50 dark:bg-dark-900/50 border-y border-slate-200/50 dark:border-slate-900">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: "99.4%", label: "Detection Accuracy" },
            { value: "0.2s", label: "Analysis Speed" },
            { value: "100%", label: "Offline Privacy" },
            { value: "4+", label: "Formats Supported" }
          ].map((m, idx) => (
            <div key={idx} className="flex flex-col gap-1">
              <span className="text-3xl font-extrabold text-brand-500 dark:text-brand-400">{m.value}</span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-6xl mx-auto px-6 py-24 flex flex-col gap-12">
        <div className="text-center flex flex-col gap-2">
          <h2 className="text-3xl font-bold">Cutting Edge Diagnostic Services</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Powered by cosine TF-IDF modeling and multi-metric stylometry classifiers.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-white dark:bg-dark-900 border border-slate-200/60 dark:border-slate-800/80 hover:border-brand-500/30 dark:hover:border-brand-500/30 transition-all hover:-translate-y-1 shadow-sm"
            >
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200/50 dark:border-slate-800 w-fit mb-4">
                {f.icon}
              </div>
              <h3 className="text-lg font-bold mb-2">{f.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
