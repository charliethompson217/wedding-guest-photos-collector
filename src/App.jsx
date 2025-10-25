import { useState } from 'react';
import Header from './components/Header';
import Gallery from './components/Gallery';
import Upload from './components/Upload';
import Footer from './components/Footer';

function App() {
  const [showGallery, setShowGallery] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState(0);
  const [totalFiles, setTotalFiles] = useState(0);
  const [totalSize, setTotalSize] = useState(0);
  const [uploadedSize, setUploadedSize] = useState(0);
  const [currentFileName, setCurrentFileName] = useState('');
  const [currentFileSize, setCurrentFileSize] = useState(0);
  const [warning, setWarning] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleViewGallery = () => {
    setStatus('');
    setShowGallery(true);
  };

  const handleBack = () => {
    setStatus('');
    setShowGallery(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center p-4">
      {!showGallery && !uploading ? (
        <Header />
      ):(<></>)}

      <main className="flex-grow flex flex-col items-center justify-center w-full max-w-4xl">
        {!showGallery ? (
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 mb-4 w-full sm:w-auto">
            <Upload
              uploading={uploading}
              setUploading={setUploading}
              status={status}
              setStatus={setStatus}
              uploadedFiles={uploadedFiles}
              setUploadedFiles={setUploadedFiles}
              totalFiles={totalFiles}
              setTotalFiles={setTotalFiles}
              totalSize={totalSize}
              setTotalSize={setTotalSize}
              uploadedSize={uploadedSize}
              setUploadedSize={setUploadedSize}
              currentFileName={currentFileName}
              setCurrentFileName={setCurrentFileName}
              currentFileSize={currentFileSize}
              setCurrentFileSize={setCurrentFileSize}
              warning={warning}
              setWarning={setWarning}
            />
            <button
              onClick={handleViewGallery}
              disabled={uploading}
              className="bg-[#D2B48C] text-[#A0522D] px-4 py-2 sm:px-6 sm:py-3 rounded-lg font-semibold hover:bg-[#A0522D] hover:text-[#FAF9F6] transition disabled:opacity-50 w-full sm:w-auto"
            >
              View Gallery
            </button>
          </div>
        ) : (
          <div className="w-full">
            <button
              onClick={handleBack}
              disabled={isModalOpen}
              className="bg-[#D2B48C] text-[#A0522D] px-4 py-2 sm:px-6 sm:py-3 rounded-lg font-semibold hover:bg-[#A0522D] hover:text-[#FAF9F6] transition mb-4 w-full sm:w-auto disabled:opacity-50"
            >
              Back
            </button>
            <Gallery onModalChange={setIsModalOpen} />
          </div>
        )}

        {status && <p className="text-[#A0522D] mt-4 text-center">{status}</p>}
        {uploading && (
          <>
            <p className="text-[#A0522D] mt-2 text-center">Uploading please do not leave this page</p>
            <p className="text-[#A0522D] mt-2 text-center">Progress: {uploadedFiles} of {totalFiles}</p>
            <p className="text-[#A0522D] mt-2 text-center">Total size: {formatSize(totalSize)}</p>
            <p className="text-[#A0522D] mt-2 text-center">Current file: {currentFileName} ({formatSize(currentFileSize)})</p>
            <p className="text-[#A0522D] mt-2 text-center">Remaining size: {formatSize(totalSize - uploadedSize)}</p>
            {warning && <p className="text-red-500 mt-2 text-center">{warning}</p>}
          </>
        )}
      </main>
      <Footer/>
    </div>
  );
}

export default App;