'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  CodeReviewRequest,
  CodeReviewResponse,
  ReviewType,
  CodeIssue,
  RefactoringSuggestion,
  submitCodeReview,
} from '@/lib/codeReview';

const LANGUAGES = [
  { value: '', label: 'Auto Detect', icon: '?' },
  { value: 'python', label: 'Python', icon: 'Py' },
  { value: 'javascript', label: 'JavaScript', icon: 'JS' },
  { value: 'typescript', label: 'TypeScript', icon: 'TS' },
  { value: 'java', label: 'Java', icon: 'Jv' },
  { value: 'go', label: 'Go', icon: 'Go' },
  { value: 'rust', label: 'Rust', icon: 'Rs' },
  { value: 'cpp', label: 'C++', icon: 'C+' },
  { value: 'other', label: 'Other', icon: '...' },
];

const REVIEW_TYPES: { value: ReviewType; label: string; description: string; icon: JSX.Element }[] = [
  {
    value: 'full',
    label: 'Full Review',
    description: 'Complete analysis with all checks',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    value: 'quick',
    label: 'Quick Review',
    description: 'Fast review focusing on critical issues',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    value: 'refactor_only',
    label: 'Refactor Only',
    description: 'Focus on refactoring suggestions',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
  },
];

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'high':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'medium':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'low':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

function getSeverityIcon(severity: string): JSX.Element {
  switch (severity) {
    case 'high':
      return (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      );
    case 'medium':
      return (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    default:
      return (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
  }
}

function getScoreColor(score: number): string {
  if (score >= 8) return 'text-emerald-600';
  if (score >= 5) return 'text-amber-600';
  return 'text-red-600';
}

function getScoreGradient(score: number): string {
  if (score >= 8) return 'from-emerald-500 to-teal-500';
  if (score >= 5) return 'from-amber-500 to-orange-500';
  return 'from-red-500 to-rose-500';
}

function ScoreCircle({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (score / 10) * circumference;

  return (
    <div className="relative w-32 h-32">
      <svg className="w-32 h-32 transform -rotate-90">
        <circle
          className="text-gray-200"
          strokeWidth="8"
          stroke="currentColor"
          fill="transparent"
          r="45"
          cx="64"
          cy="64"
        />
        <circle
          className={`${getScoreColor(score)} transition-all duration-1000 ease-out`}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r="45"
          cx="64"
          cy="64"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <span className={`text-4xl font-bold ${getScoreColor(score)}`}>{score}</span>
          <span className="text-gray-400 text-lg">/10</span>
        </div>
      </div>
    </div>
  );
}

function IssueCard({ issue, index }: { issue: CodeIssue; index: number }) {
  return (
    <div
      className="group bg-white border border-gray-100 rounded-lg p-3 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start gap-3">
        <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${getSeverityColor(issue.severity)}`}>
          {getSeverityIcon(issue.severity)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center flex-wrap gap-1.5 mb-1.5">
            <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${getSeverityColor(issue.severity)}`}>
              {issue.severity.toUpperCase()}
            </span>
            <span className="px-2 py-0.5 text-xs font-medium rounded bg-gray-100 text-gray-600">
              {issue.category}
            </span>
            {issue.line_number && (
              <span className="px-2 py-0.5 text-xs font-mono rounded bg-indigo-50 text-indigo-600">
                L{issue.line_number}
              </span>
            )}
          </div>
          <p className="text-gray-800 text-sm font-medium mb-2">{issue.description}</p>
          <div className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-lg p-2.5 border border-gray-100">
            <div className="flex items-start gap-1.5">
              <svg className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <p className="text-xs text-gray-700">{issue.suggestion}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Utility functions for clipboard and download
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);
    return false;
  }
}

function getFileExtension(language: string): string {
  const extensionMap: Record<string, string> = {
    python: 'py',
    javascript: 'js',
    typescript: 'ts',
    java: 'java',
    go: 'go',
    rust: 'rs',
    cpp: 'cpp',
    other: 'txt',
  };
  return extensionMap[language] || 'txt';
}

function downloadCode(code: string, language: string): void {
  const extension = getFileExtension(language);
  const blob = new Blob([code], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `refactored_code.${extension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Utility: Check if a line is a comment
function isCommentLine(line: string): boolean {
  const trimmed = line.trim();
  // Python, Shell comments
  if (trimmed.startsWith('#')) return true;
  // JS, TS, Java, C++, Go, Rust comments
  if (trimmed.startsWith('//')) return true;
  // Block comments
  if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/')) return true;
  // Docstrings (Python)
  if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) return true;
  return false;
}

// Utility: Check if a line is documentation
function isDocumentationLine(line: string): boolean {
  const trimmed = line.trim();
  // JSDoc, Javadoc
  if (trimmed.startsWith('/**') || trimmed.match(/^\*\s+@(param|return|throws|description)/)) return true;
  // Python docstrings
  if (trimmed.match(/^("""|''').+("""|''')$/) || trimmed.startsWith('"""') || trimmed.startsWith("'''")) return true;
  return false;
}

// Diff type for each line
type DiffType = 'unchanged' | 'added' | 'modified' | 'comment-added';

interface DiffLine {
  content: string;
  type: DiffType;
  originalIndex?: number;
}

// Simple diff algorithm
function computeDiff(original: string, refactored: string): DiffLine[] {
  const originalLines = original.split('\n');
  const refactoredLines = refactored.split('\n');
  const result: DiffLine[] = [];

  // Build a map of original lines for quick lookup
  const originalSet = new Set(originalLines.map(l => l.trim()));

  refactoredLines.forEach((line, index) => {
    const trimmedLine = line.trim();

    // Check if line exists in original
    if (originalSet.has(trimmedLine)) {
      result.push({ content: line, type: 'unchanged', originalIndex: index });
    } else if (isCommentLine(line) || isDocumentationLine(line)) {
      // Added comment/documentation - less emphasis
      result.push({ content: line, type: 'comment-added', originalIndex: index });
    } else {
      // Check if it's a modification of an existing line
      const possibleMatch = originalLines.find(ol => {
        const similarity = getSimilarity(ol.trim(), trimmedLine);
        return similarity > 0.5; // 50% similar
      });

      if (possibleMatch) {
        result.push({ content: line, type: 'modified', originalIndex: index });
      } else {
        result.push({ content: line, type: 'added', originalIndex: index });
      }
    }
  });

  return result;
}

// Simple string similarity (ratio of matching characters)
function getSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 1;
  if (str1.length === 0 || str2.length === 0) return 0;

  let matches = 0;
  const minLen = Math.min(str1.length, str2.length);
  const maxLen = Math.max(str1.length, str2.length);

  for (let i = 0; i < minLen; i++) {
    if (str1[i] === str2[i]) matches++;
  }

  return matches / maxLen;
}

// Code block with line numbers component
function CodeBlock({
  code,
  variant,
}: {
  code: string;
  variant: 'original' | 'refactored';
}) {
  const lines = code.split('\n');
  const bgClass = variant === 'original'
    ? 'bg-gradient-to-br from-gray-50 to-slate-100'
    : 'bg-gradient-to-br from-emerald-50 to-teal-50';
  const borderClass = variant === 'original'
    ? 'border-gray-200'
    : 'border-emerald-200';
  const lineNumberBg = variant === 'original'
    ? 'bg-gray-100 text-gray-500'
    : 'bg-emerald-100 text-emerald-600';

  return (
    <div className={`rounded-xl border ${borderClass} overflow-hidden ${bgClass}`}>
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full text-sm font-mono">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className="hover:bg-white/50 transition-colors">
                <td className={`px-3 py-0.5 text-right select-none ${lineNumberBg} border-r ${borderClass} w-12 sticky left-0`}>
                  {index + 1}
                </td>
                <td className="px-4 py-0.5 whitespace-pre text-gray-800">
                  {line || ' '}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Diff code block with highlighting
function DiffCodeBlock({
  originalCode,
  refactoredCode,
}: {
  originalCode: string;
  refactoredCode: string;
}) {
  const diffLines = computeDiff(originalCode, refactoredCode);

  const getLineBgColor = (type: DiffType): string => {
    switch (type) {
      case 'added':
        return 'bg-emerald-100 border-l-4 border-emerald-500';
      case 'modified':
        return 'bg-amber-50 border-l-4 border-amber-400';
      case 'comment-added':
        return 'bg-gray-50 border-l-2 border-gray-300';
      default:
        return '';
    }
  };

  const getLineIcon = (type: DiffType): JSX.Element | null => {
    switch (type) {
      case 'added':
        return (
          <span className="text-emerald-600 font-bold mr-2">+</span>
        );
      case 'modified':
        return (
          <span className="text-amber-600 font-bold mr-2">~</span>
        );
      case 'comment-added':
        return (
          <span className="text-gray-400 font-bold mr-2">+</span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="rounded-xl border border-emerald-200 overflow-hidden bg-gradient-to-br from-emerald-50 to-teal-50">
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full text-sm font-mono">
          <tbody>
            {diffLines.map((diffLine, index) => (
              <tr
                key={index}
                className={`hover:bg-white/30 transition-colors ${getLineBgColor(diffLine.type)}`}
              >
                <td className="px-3 py-0.5 text-right select-none bg-emerald-100 text-emerald-600 border-r border-emerald-200 w-12 sticky left-0">
                  {index + 1}
                </td>
                <td className={`px-4 py-0.5 whitespace-pre ${diffLine.type === 'comment-added' ? 'text-gray-500 italic' : 'text-gray-800'}`}>
                  {getLineIcon(diffLine.type)}
                  {diffLine.content || ' '}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Code Comparison (Diff) Section Component
function CodeComparisonSection({
  originalCode,
  refactoredCode,
  language,
}: {
  originalCode: string;
  refactoredCode: string;
  language: string;
}) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCopy = async () => {
    const success = await copyToClipboard(refactoredCode);
    if (success) {
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    }
  };

  const handleDownload = () => {
    downloadCode(refactoredCode, language);
  };

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between gap-2 mb-2 hover:bg-gray-50 rounded-lg p-2 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center text-white">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-sm font-semibold text-gray-900">Code Comparison</h3>
          <span className="text-xs text-gray-500">(click to {isExpanded ? 'hide' : 'show'})</span>
        </div>
        <svg
          className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="space-y-2">

      {/* Two Column Grid for Code Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Original Code */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 text-xs font-semibold rounded-lg bg-gray-200 text-gray-700">
              Original Code
            </span>
          </div>
          <CodeBlock code={originalCode} variant="original" />
        </div>

        {/* Refactored Code with Diff Highlighting */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-100 text-emerald-700">
              Refactored Code
            </span>
            <span className="px-2 py-0.5 text-xs rounded bg-emerald-500 text-white">with changes</span>
          </div>
          <DiffCodeBlock originalCode={originalCode} refactoredCode={refactoredCode} />
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 mb-4 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-100 border-l-2 border-emerald-500"></span>
          <span className="text-gray-600">Added line</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-50 border-l-2 border-amber-400"></span>
          <span className="text-gray-600">Modified line</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-gray-50 border-l-2 border-gray-300"></span>
          <span className="text-gray-600">Comment added</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
        <button
          onClick={handleCopy}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
            copyStatus === 'copied'
              ? 'bg-emerald-500 text-white'
              : 'bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5'
          }`}
        >
          {copyStatus === 'copied' ? (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
              Copy Refactored Code
            </>
          )}
        </button>

        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white shadow-lg shadow-teal-500/25 hover:shadow-teal-500/40 hover:-translate-y-0.5 transition-all duration-300"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download Code
        </button>
      </div>
        </div>
      )}
    </div>
  );
}

function RefactoringCard({ suggestion, index }: { suggestion: RefactoringSuggestion; index: number }) {
  return (
    <div
      className="group bg-white border border-gray-100 rounded-lg p-3 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start gap-2 mb-2">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-gray-900 text-sm">{suggestion.title}</h4>
          <p className="text-gray-600 text-xs mt-0.5">{suggestion.description}</p>
        </div>
      </div>

      {suggestion.before_code && (
        <div className="mb-2">
          <span className="inline-block px-2 py-0.5 text-xs font-semibold rounded bg-red-100 text-red-600 mb-1">Before</span>
          <pre className="bg-gradient-to-r from-red-50 to-rose-50 border border-red-100 rounded-lg p-2 text-xs overflow-x-auto font-mono text-gray-800 max-h-32 overflow-y-auto">
            <code>{suggestion.before_code}</code>
          </pre>
        </div>
      )}

      {suggestion.after_code && (
        <div>
          <span className="inline-block px-2 py-0.5 text-xs font-semibold rounded bg-emerald-100 text-emerald-600 mb-1">After</span>
          <pre className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 rounded-lg p-2 text-xs overflow-x-auto font-mono text-gray-800 max-h-32 overflow-y-auto">
            <code>{suggestion.after_code}</code>
          </pre>
        </div>
      )}
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-indigo-200 rounded-full"></div>
        <div className="absolute top-0 left-0 w-16 h-16 border-4 border-indigo-600 rounded-full animate-spin border-t-transparent"></div>
      </div>
      <p className="text-gray-600 mt-6 font-medium">Analyzing your code...</p>
      <p className="text-gray-400 text-sm mt-2">This may take a few seconds</p>
    </div>
  );
}

function ResultsSection({
  result,
  originalCode,
  language,
}: {
  result: CodeReviewResponse;
  originalCode: string;
  language: string;
}) {
  return (
    <div className="space-y-4 animate-fade-in">
      {/* Score and Summary Combined */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Score Section - Compact */}
        <div className={`lg:col-span-2 relative overflow-hidden bg-gradient-to-br ${getScoreGradient(result.score)} rounded-xl p-4 text-white`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="relative flex items-center gap-4">
            <div className="bg-white rounded-xl p-1">
              <ScoreCircle score={result.score} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white/90">Quality Score</h3>
              <p className="text-white/70 text-xs mt-0.5">AI analysis</p>
            </div>
          </div>
        </div>

        {/* Summary Section - Compact */}
        <div className="lg:col-span-3 bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-gray-900">Summary</h3>
          </div>
          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap line-clamp-3">{result.summary}</p>
        </div>
      </div>

      {/* Issues and Refactoring in 2-column grid */}
      {(result.issues.length > 0 || result.refactoring_suggestions.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Issues Section */}
          {result.issues.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center text-white">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-900">
                  Issues
                  <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-md bg-red-100 text-red-600">
                    {result.issues.length}
                  </span>
                </h3>
              </div>
              <div className="space-y-3">
                {result.issues.map((issue, index) => (
                  <IssueCard key={index} issue={issue} index={index} />
                ))}
              </div>
            </div>
          )}

          {/* Refactoring Suggestions Section */}
          {result.refactoring_suggestions.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-900">
                  Refactoring
                  <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-md bg-purple-100 text-purple-600">
                    {result.refactoring_suggestions.length}
                  </span>
                </h3>
              </div>
              <div className="space-y-3">
                {result.refactoring_suggestions.map((suggestion, index) => (
                  <RefactoringCard key={index} suggestion={suggestion} index={index} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Code Comparison Section - Only show if refactored_code exists */}
      {result.refactored_code && (
        <CodeComparisonSection
          originalCode={originalCode}
          refactoredCode={result.refactored_code}
          language={language}
        />
      )}

      {/* Review Timestamp */}
      <div className="flex items-center justify-center gap-2 text-xs text-gray-400 pt-2">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Reviewed: {new Date(result.reviewed_at).toLocaleString()}</span>
      </div>
    </div>
  );
}

export default function CodeReviewPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('');
  const [reviewType, setReviewType] = useState<ReviewType>('full');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CodeReviewResponse | null>(null);
  const [error, setError] = useState('');
  const [inputCollapsed, setInputCollapsed] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const handleSubmit = async () => {
    if (!code.trim()) {
      setError('Please enter code to review.');
      return;
    }

    setError('');
    setLoading(true);
    setResult(null);

    try {
      const request: CodeReviewRequest = {
        code: code.trim(),
        review_type: reviewType,
      };

      if (language) {
        request.language = language;
      }

      const response = await submitCodeReview(request);
      setResult(response);
      setInputCollapsed(true); // Auto-collapse input when results arrive
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
        if (err.message.includes('Authentication required')) {
          router.push('/login');
        }
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-indigo-200 rounded-full"></div>
          <div className="absolute top-0 left-0 w-16 h-16 border-4 border-indigo-600 rounded-full animate-spin border-t-transparent"></div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 py-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">AI Code Review</h1>
          </div>
          <p className="text-gray-600 text-sm ml-10">
            Get instant AI-powered feedback on your code quality, issues, and refactoring suggestions.
          </p>
        </div>

        <div className={`grid grid-cols-1 gap-4 ${result && inputCollapsed ? 'lg:grid-cols-1' : result ? 'lg:grid-cols-[360px_1fr]' : 'lg:grid-cols-2'}`}>
          {/* Input Section */}
          <div className={`bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl shadow-indigo-500/5 border border-white/50 transition-all duration-300 ${inputCollapsed ? 'p-2' : 'p-4'}`}>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Submit Code</h2>
              </div>
              {result && (
                <button
                  onClick={() => setInputCollapsed(!inputCollapsed)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                  title={inputCollapsed ? 'Expand input' : 'Collapse input'}
                >
                  <svg
                    className={`w-5 h-5 text-gray-500 transition-transform ${inputCollapsed ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              )}
            </div>

            {!inputCollapsed && (
              <>

            {/* Language Selection */}
            <div className="mb-3">
              <label
                htmlFor="language"
                className="block text-xs font-medium text-gray-700 mb-1.5"
              >
                Programming Language
              </label>
              <div className="relative">
                <select
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border-2 border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 transition-all duration-200 bg-white/50 appearance-none cursor-pointer hover:border-gray-300"
                  disabled={loading}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Review Type Selection */}
            <div className="mb-3">
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Review Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {REVIEW_TYPES.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setReviewType(type.value)}
                    disabled={loading}
                    className={`relative px-2 py-2 rounded-lg border-2 transition-all duration-200 text-left group ${
                      reviewType === type.value
                        ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-md shadow-indigo-500/10'
                        : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                    } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <div className={`mb-1 ${reviewType === type.value ? 'text-indigo-600' : 'text-gray-400 group-hover:text-indigo-500'} transition-colors`}>
                      {type.icon}
                    </div>
                    <div className={`font-semibold text-xs ${reviewType === type.value ? 'text-indigo-700' : 'text-gray-700'}`}>
                      {type.label}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5 line-clamp-2">{type.description}</div>
                    {reviewType === type.value && (
                      <div className="absolute top-2 right-2">
                        <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Code Textarea */}
            <div className="mb-3">
              <label
                htmlFor="code"
                className="block text-xs font-medium text-gray-700 mb-1.5"
              >
                Code to Review
              </label>
              <div className="relative">
                <textarea
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Paste your code here..."
                  className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 transition-all duration-200 font-mono text-xs resize-none bg-slate-50 hover:border-gray-300"
                  style={{ height: '300px' }}
                  disabled={loading}
                />
                <div className="absolute bottom-2 right-2 text-xs text-gray-400 bg-white/80 px-1 rounded">
                  {code.length} chars
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-3 p-2 text-xs rounded-lg bg-red-50 border border-red-100 text-red-700 flex items-center gap-1.5">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={loading || !code.trim()}
              className="w-full py-2.5 px-4 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <span>Start AI Review</span>
                </>
              )}
            </button>
            </>
            )}

            {inputCollapsed && (
              <div className="text-center py-2">
                <p className="text-xs text-gray-500">Input section collapsed</p>
                <button
                  onClick={() => setInputCollapsed(false)}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-medium mt-1"
                >
                  Click arrow to expand
                </button>
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl shadow-indigo-500/5 p-4 border border-white/50">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Review Results</h2>
            </div>

            {loading ? (
              <LoadingSpinner />
            ) : result ? (
              <ResultsSection result={result} originalCode={code} language={language} />
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center mb-3">
                  <svg
                    className="w-8 h-8 text-gray-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium text-sm mb-1">No results yet</p>
                <p className="text-gray-400 text-xs text-center max-w-xs">
                  Submit code to see AI review
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
