import React, { useState, useCallback } from 'react';
import { Upload, X, Image as ImageIcon, Check } from 'lucide-react';
import { motion } from 'framer-motion';

interface ImageUploadProps {
  onUpload: (files: File[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  acceptedTypes?: string;
}

const ImageUpload: React.FC<ImageUploadProps> = ({
  onUpload,
  maxFiles = 5,
  maxSizeMB = 5,
  acceptedTypes = 'image/jpeg,image/png,image/webp',
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    
    const newFiles: File[] = [];
    const newPreviews: string[] = [];
    
    for (let i = 0; i < Math.min(selectedFiles.length, maxFiles - files.length); i++) {
      const file = selectedFiles[i];
      
      // Validate file type
      if (!acceptedTypes.includes(file.type)) {
        alert(`File ${file.name} is not a supported image type.`);
        continue;
      }
      
      // Validate file size
      if (file.size > maxSizeMB * 1024 * 1024) {
        alert(`File ${file.name} exceeds ${maxSizeMB}MB limit.`);
        continue;
      }
      
      newFiles.push(file);
      const preview = URL.createObjectURL(file);
      newPreviews.push(preview);
    }
    
    const updatedFiles = [...files, ...newFiles];
    const updatedPreviews = [...previews, ...newPreviews];
    
    setFiles(updatedFiles);
    setPreviews(updatedPreviews);
    onUpload(updatedFiles);
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }, [files]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    
    URL.revokeObjectURL(previews[index]);
    
    setFiles(newFiles);
    setPreviews(newPreviews);
    onUpload(newFiles);
  };

  const simulateUpload = () => {
    if (files.length === 0) return;
    
    setUploading(true);
    // In a real app, you would upload to your backend here
    setTimeout(() => {
      setUploading(false);
      alert(`${files.length} image(s) uploaded successfully!`);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      <div
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${
          dragOver
            ? 'border-red-500 bg-red-500/10'
            : 'border-gray-700 hover:border-gray-500'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-900 flex items-center justify-center">
            <Upload size={28} className="text-gray-400" />
          </div>
          
          <h3 className="text-xl font-bold text-white mb-2">
            Drag & drop your images here
          </h3>
          
          <p className="text-gray-400 mb-6">
            Upload up to {maxFiles} images. Supported: JPG, PNG, WebP. Max {maxSizeMB}MB each.
          </p>
          
          <label className="cursor-pointer">
            <input
              type="file"
              multiple
              accept={acceptedTypes}
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files)}
            />
            <div className="inline-flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-6 rounded-lg transition-colors">
              <ImageIcon size={20} />
              <span>BROWSE FILES</span>
            </div>
          </label>
        </div>
      </div>

      {/* Preview grid */}
      {previews.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-bold text-white">
              Selected Images ({files.length}/{maxFiles})
            </h4>
            <button
              onClick={simulateUpload}
              disabled={uploading}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-700 text-white font-medium py-2 px-6 rounded-lg flex items-center space-x-2"
            >
              {uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>UPLOADING...</span>
                </>
              ) : (
                <>
                  <Check size={20} />
                  <span>UPLOAD IMAGES</span>
                </>
              )}
            </button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {previews.map((preview, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative group"
              >
                <div className="aspect-square rounded-xl overflow-hidden bg-gray-800">
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                  <button
                    onClick={() => removeFile(index)}
                    className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-white hover:bg-red-700"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <div className="mt-2 text-xs text-gray-400 truncate">
                  {files[index].name}
                </div>
                <div className="text-xs text-gray-500">
                  {(files[index].size / 1024 / 1024).toFixed(2)} MB
                </div>
              </motion.div>
            ))}
            
            {files.length < maxFiles && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-gray-700 hover:border-gray-500 flex flex-col items-center justify-center cursor-pointer transition-colors">
                <input
                  type="file"
                  multiple
                  accept={acceptedTypes}
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
                <div className="w-12 h-12 rounded-full bg-gray-900 flex items-center justify-center mb-2">
                  <Upload size={24} className="text-gray-400" />
                </div>
                <div className="text-gray-400 text-sm">Add more</div>
              </label>
            )}
          </div>
        </div>
      )}

      {/* Upload tips */}
      <div className="bg-gray-900/50 rounded-xl p-6">
        <h4 className="text-white font-bold mb-3">Upload Tips</h4>
        <ul className="text-gray-400 text-sm space-y-2">
          <li className="flex items-start space-x-2">
            <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></div>
            <span>Use high‑quality images with good lighting</span>
          </li>
          <li className="flex items-start space-x-2">
            <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></div>
            <span>Show product from multiple angles</span>
          </li>
          <li className="flex items-start space-x-2">
            <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></div>
            <span>Include a plain background for best results</span>
          </li>
          <li className="flex items-start space-x-2">
            <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></div>
            <span>Recommended size: 800×800 pixels or larger</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default ImageUpload;