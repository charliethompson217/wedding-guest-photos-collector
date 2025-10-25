import { useState, useEffect, useRef } from 'react';
import { getUrl, list } from 'aws-amplify/storage';

function getTimestampFromPath(path) {
  const filename = path.split('/').pop();
  const parts = filename.split('-');
  if (parts.length >= 3) {
    return parseInt(parts[0], 10);
  }
  return 0;
}

export default function Gallery({ onModalChange }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [allMedia, setAllMedia] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchEndX, setTouchEndX] = useState(null);
  const [cropToSquare, setCropToSquare] = useState(false);
  const itemsPerPage = 50;
  const modalRef = useRef(null);

  const loadAllMedia = async () => {
    setLoading(true);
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

      const filteredItems = items.filter(item => item.size > 0);
      filteredItems.sort((a, b) => {
        const tsA = getTimestampFromPath(a.path);
        const tsB = getTimestampFromPath(b.path);
        return tsB - tsA;
      });

      const mediaItems = await Promise.all(
        filteredItems.map(async (item) => {
          const { url } = await getUrl({
            path: item.path,
            options: { level: 'public' }
          });
          const mediaUrl = url.toString();
          const mediaType = /\.(mp4|mov)$/i.test(item.path) ? 'video' : 'image';
          return { url: mediaUrl, type: mediaType };
        })
      );

      setAllMedia(mediaItems);
    } catch (error) {
      setError(`Gallery load failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllMedia();
  }, []);

  const displayedMedia = allMedia.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(allMedia.length / itemsPerPage);

  const openModal = (index) => {
    setSelectedIndex((currentPage - 1) * itemsPerPage + index);
  };

  const closeModal = () => {
    setSelectedIndex(null);
  };

  const nextMedia = () => {
    setSelectedIndex((prev) => (prev + 1) % allMedia.length);
  };

  const prevMedia = () => {
    setSelectedIndex((prev) => (prev - 1 + allMedia.length) % allMedia.length);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (selectedIndex === null) return;
      if (e.key === 'ArrowRight') nextMedia();
      if (e.key === 'ArrowLeft') prevMedia();
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex]);

  const handleTouchStart = (e) => {
    e.preventDefault();
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStartX || !touchEndX) return;
    const deltaX = touchStartX - touchEndX;
    if (deltaX > 50) nextMedia();
    if (deltaX < -50) prevMedia();
    setTouchStartX(null);
    setTouchEndX(null);
  };

  const handleModalClick = (e) => {
    if (e.target === modalRef.current) closeModal();
  };

  useEffect(() => {
    if (selectedIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedIndex]);

  useEffect(() => {
    if (onModalChange) {
      onModalChange(selectedIndex !== null);
    }
  }, [selectedIndex, onModalChange]);

  return (
    <div className="mt-4 sm:mt-8 w-full">
      {error ? (
        <p className="text-[#A0522D] text-center">{error}</p>
      ) : loading ? (
        <p className="text-[#A0522D] text-center">Loading media...</p>
      ) : allMedia.length > 0 ? (
        <>
          <div className="flex justify-center items-center mt-4 space-x-4">
            <button
              disabled={currentPage === 1 || loading}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-4 py-2 bg-[#A0522D] text-white rounded disabled:opacity-50"
            >
              Prev
            </button>
            <span className="text-[#A0522D]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages || loading}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-4 py-2 bg-[#A0522D] text-white rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
          <div className="flex justify-center mb-4">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cropToSquare}
                onChange={() => setCropToSquare(!cropToSquare)}
                className="mr-2"
              />
              <span className="text-[#A0522D]">Center crop to square</span>
            </label>
          </div>
          <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1 ${cropToSquare ? '' : 'items-start'}`}>
            {displayedMedia.map((item, index) => (
              <div
                key={item.url}
                className={`${cropToSquare ? 'aspect-square overflow-hidden border border-gray-200' : ''} cursor-pointer`}
                onClick={() => openModal(index)}
              >
                {item.type === 'video' ? (
                  <video
                    src={item.url}
                    className={`w-full ${cropToSquare ? 'h-full object-cover' : 'h-auto object-contain rounded-sm'} object-center`}
                    preload="metadata"
                    muted
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={`Wedding media ${index + 1}`}
                    className={`w-full ${cropToSquare ? 'h-full object-cover' : 'h-auto object-contain rounded-sm'} object-center`}
                    loading="lazy"
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-center items-center mt-4 space-x-4">
            <button
              disabled={currentPage === 1 || loading}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-4 py-2 bg-[#A0522D] text-white rounded disabled:opacity-50"
            >
              Prev
            </button>
            <span className="text-[#A0522D]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages || loading}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-4 py-2 bg-[#A0522D] text-white rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <p className="text-[#A0522D] text-center">No media yet. Be the first to upload!</p>
      )}

      {selectedIndex !== null && (
        <div
          ref={modalRef}
          className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50"
          onClick={handleModalClick}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <button
            onClick={closeModal}
            className="absolute top-4 right-4 text-white text-3xl"
          >
            &times;
          </button>
          <button
            onClick={prevMedia}
            className="absolute left-4 text-white text-4xl"
          >
            &lt;
          </button>
          <div className="flex items-center justify-center w-full h-full px-8">
            {allMedia[selectedIndex].type === 'video' ? (
              <video
                src={allMedia[selectedIndex].url}
                controls
                autoPlay
                className="max-w-full max-h-full"
              />
            ) : (
              <img
                src={allMedia[selectedIndex].url}
                alt="Full media"
                className="max-w-full max-h-full"
              />
            )}
          </div>
          <button
            onClick={nextMedia}
            className="absolute right-4 text-white text-4xl"
          >
            &gt;
          </button>
        </div>
      )}
    </div>
  );
}