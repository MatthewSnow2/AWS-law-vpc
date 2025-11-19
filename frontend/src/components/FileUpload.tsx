/**
 * FileUpload - Document upload component
 */

import React, { useRef } from 'react';
import { FileUploadProps } from '@/types';
import { Upload, AlertCircle } from 'lucide-react';

export const FileUpload: React.FC<FileUploadProps> = ({ onUpload, loading }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'doc', 'txt'];
  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

  const validateFile = (file: File): boolean => {
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError(`File type not supported. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      setUploadError(`File size exceeds 50MB limit`);
      return false;
    }

    setUploadError(null);
    return true;
  };

  const handleFileSelect = (file: File) => {
    if (validateFile(file)) {
      onUpload(file);
    }
  };

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files?.[0]) {
      handleFileSelect(files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files?.[0]) {
      handleFileSelect(files[0]);
    }
  };

  return (
    <div className="space-y-2">
      {/* Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleInputChange}
          accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',')}
          disabled={loading}
          className="hidden"
        />

        <Upload className="mx-auto mb-2 text-gray-400" size={24} />
        <p className="text-sm font-medium text-gray-700">
          {loading ? 'Uploading...' : 'Drop file here or click to upload'}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          PDF, DOCX, DOC, TXT up to 50MB
        </p>
      </div>

      {/* Error Message */}
      {uploadError && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle size={16} className="text-red-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-red-600">{uploadError}</p>
        </div>
      )}
    </div>
  );
};
