import { useRef, useState, useEffect } from 'react';
import { post } from 'aws-amplify/api';
import { list } from 'aws-amplify/storage';
import axios from 'axios';

export default function Upload({ 
  uploading, 
  setUploading, 
  setStatus, 
  uploadedFiles, 
  setUploadedFiles, 
  totalFiles, 
  setTotalFiles,
  totalSize,
  setTotalSize,
  uploadedSize,
  setUploadedSize,
  currentFileName,
  setCurrentFileName,
  currentFileSize,
  setCurrentFileSize,
  warning,
  setWarning 
}) {
  const fileInputRef = useRef(null);
  const [worker, setWorker] = useState(null);

  useEffect(() => {
    const w = new Worker('/hashWorker.js');
    setWorker(w);
    return () => w.terminate();
  }, []);

  const handleUploadClick = () => {
    if (uploading || !worker) return;
    fileInputRef.current.click();
  };

  const computeHash = (file) => {
    return new Promise((resolve, reject) => {
      const messageId = Date.now();
      const onMessage = (e) => {
        if (e.data.id === messageId) {
          worker.removeEventListener('message', onMessage);
          if (e.data.error) {
            reject(new Error(e.data.error));
          } else {
            resolve(e.data.hash);
          }
        }
      };
      worker.addEventListener('message', onMessage);
      worker.postMessage({ file, id: messageId });
    });
  };

  const handleFileChange = async (e) => {
    let files = Array.from(e.target.files);
    if (files.length === 0) return;

    files.sort((a, b) => a.size - b.size);
    
    setUploading(true);
    setStatus(`Checking for duplicates...`);

    const existingHashes = new Set();
    try {
      let page = await list({
        path: 'public/wedding-photos/',
        options: { level: 'public', pageSize: 1000 }
      });
      let items = [...page.items];
      while (page.hasNextPage) {
        page = await page.next();
        items.push(...page.items);
      }

      items.forEach(item => {
        if (item.size > 0) {
          const filename = item.path.split('/').pop();
          const parts = filename.split('-');
          if (parts.length >= 3) {
            const hash = parts[1]; // timestamp-hash-filename
            existingHashes.add(hash);
          }
        }
      });
    } catch (error) {
      console.error('Error listing existing files:', error);
      setStatus(`Failed to check duplicates: ${error.message}. Proceeding without deduplication.`);
    }

    const filesToUpload = [];
    let skipped = 0;
    for (const file of files) {
      setStatus(`Hashing ${file.name}...`);
      setCurrentFileName(file.name);
      setCurrentFileSize(file.size);
      try {
        const hash = await computeHash(file);
        if (existingHashes.has(hash)) {
          skipped++;
          setStatus(`Skipping duplicate ${file.name}`);
          continue;
        }
        filesToUpload.push({ file, hash });
      } catch (hashError) {
        setStatus(`Hashing failed for ${file.name}: ${hashError.message}`);
        skipped++;
      }
    }

    if (filesToUpload.length === 0) {
      setStatus(`All ${files.length} files are duplicates. Nothing to upload.`);
      setUploading(false);
      setCurrentFileName('');
      setCurrentFileSize(0);
      setWarning('');
      e.target.value = '';
      return;
    }

    setTotalFiles(filesToUpload.length);
    const total = filesToUpload.reduce((acc, f) => acc + f.file.size, 0);
    setTotalSize(total);
    setUploadedSize(0);
    setUploadedFiles(0);
    setStatus(`Uploading ${filesToUpload.length} unique files...`);

    try {
      for (const { file, hash } of filesToUpload) {
        setCurrentFileName(file.name);
        setCurrentFileSize(file.size);
        if (file.size > 300 * 1024 * 1024) {
          setWarning('This file is over 300MB and may take some time to upload.');
        } else {
          setWarning('');
        }

        const operation = post({
          apiName: 'weddingphotosAPI',
          path: '/get-signed-url',
          options: {
            body: { fileName: file.name, fileType: file.type, hash }
          }
        });
        const apiResponse = await operation.response;
        const { signedUrl } = await apiResponse.body.json();

        setStatus(`Uploading ${file.name}...`);
        await axios.put(signedUrl, file, {
          headers: { 'Content-Type': file.type }
        });

        setUploadedFiles((prev) => prev + 1);
        setUploadedSize((prev) => prev + file.size);
        setWarning('');
      }

      setStatus(`Uploaded ${filesToUpload.length} unique files successfully! Skipped ${skipped} duplicates.`);
    } catch (error) {
      setStatus(`Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
      setUploadedFiles(0);
      setTotalFiles(0);
      setCurrentFileName('');
      setCurrentFileSize(0);
      setWarning('');
      e.target.value = '';
    }
  };

  return (
    <>
      <button
        onClick={handleUploadClick}
        disabled={uploading || !worker}
        className="bg-[#D2B48C] text-[#A0522D] px-4 py-2 sm:px-6 sm:py-3 rounded-lg font-semibold hover:bg-[#A0522D] hover:text-[#FAF9F6] transition disabled:opacity-50 w-full sm:w-auto"
      >
        {uploading ? 'Uploading...' : 'Upload Photos/Videos'}
      </button>

      <input
        type="file"
        accept="image/*,video/*"
        onChange={handleFileChange}
        ref={fileInputRef}
        multiple
        className="hidden"
      />
    </>
  );
}