/**
 * CitationsSidebar - Display citations from messages
 */

import React from 'react';
import { CitationSidebarProps, Citation, DocumentMetadata } from '@/types';
import { FileText, ExternalLink, Percent } from 'lucide-react';

export const CitationsSidebar: React.FC<CitationSidebarProps> = ({ citations, documents }) => {
  const [activeTab, setActiveTab] = React.useState<'citations' | 'documents'>('citations');

  const getDocumentById = (docId: string): DocumentMetadata | undefined => {
    return documents.find((d) => d.documentId === docId);
  };

  const groupedCitations = citations.reduce(
    (acc, citation) => {
      const doc = getDocumentById(citation.documentId);
      const key = doc?.fileName || citation.documentName;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(citation);
      return acc;
    },
    {} as Record<string, Citation[]>
  );

  return (
    <div className="w-72 border-l border-gray-200 bg-white flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-bold text-gray-900">Sources & Documents</h2>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('citations')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'citations'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Citations ({citations.length})
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'documents'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Documents ({documents.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'citations' ? (
          <div className="p-4 space-y-4">
            {citations.length === 0 ? (
              <div className="text-center text-gray-500 text-sm py-8">
                No citations in current message.
              </div>
            ) : (
              Object.entries(groupedCitations).map(([docName, cits]) => (
                <div key={docName} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      <FileText size={16} className="text-blue-600 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <h4 className="font-medium text-gray-900 text-sm break-words">
                          {docName}
                        </h4>
                        <p className="text-xs text-gray-500">{cits.length} citation{cits.length !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 ml-6">
                    {cits.map((citation, idx) => (
                      <div
                        key={idx}
                        className="p-2 bg-gray-50 rounded border border-gray-200 hover:border-blue-300 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="flex-1 min-w-0">
                            {citation.pageNumber && (
                              <p className="text-xs font-medium text-gray-600">
                                Page {citation.pageNumber}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-xs">
                            <Percent size={12} className="text-green-600" />
                            <span className="text-green-600 font-medium">
                              {Math.round(citation.confidence * 100)}%
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-gray-700 line-clamp-2">
                          {citation.excerpt}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="p-4 space-y-2">
            {documents.length === 0 ? (
              <div className="text-center text-gray-500 text-sm py-8">
                No documents uploaded yet.
              </div>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.documentId}
                  className="p-3 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 text-sm break-words">
                        {doc.fileName}
                      </h4>
                      <div className="space-y-1 mt-1">
                        <p className="text-xs text-gray-500">
                          Type: {doc.documentType}
                        </p>
                        <p className="text-xs text-gray-500">
                          Size: {formatFileSize(doc.fileSize)}
                        </p>
                        <p className="text-xs text-gray-500">
                          Uploaded: {formatDate(doc.uploadedAt)}
                        </p>
                        <div
                          className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                            doc.status === 'indexed'
                              ? 'bg-green-100 text-green-800'
                              : doc.status === 'processing'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {doc.status}
                        </div>
                      </div>
                    </div>
                    <a
                      href={doc.s3Uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 flex-shrink-0"
                    >
                      <ExternalLink size={16} />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
