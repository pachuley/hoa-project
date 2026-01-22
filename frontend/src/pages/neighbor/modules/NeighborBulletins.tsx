import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../../../utils/api';
import { Bulletin } from '../../../types';

export default function NeighborBulletins() {
  const [bulletins, setBulletins] = useState<Bulletin[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const observer = useRef<IntersectionObserver>();

  const lastElementRef = useCallback((node: HTMLDivElement | null) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(prev => prev + 1);
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore]);

  useEffect(() => {
    fetchBulletins();
  }, [page]);

  const fetchBulletins = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/bulletins?page=${page}&limit=10`);
      const newBulletins = response.data;
      if (newBulletins.length === 0) {
        setHasMore(false);
      } else {
        setBulletins(prev => [...prev, ...newBulletins]);
      }
    } catch (error) {
      console.error('Failed to fetch bulletins:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4">Bulletin Board</h3>
      <div className="space-y-4">
        {bulletins.map((bulletin, index) => (
          <div
            key={bulletin.id}
            ref={index === bulletins.length - 1 ? lastElementRef : null}
            className="bg-white shadow rounded-lg p-6"
          >
            <h4 className="text-xl font-semibold mb-2">{bulletin.title}</h4>
            {bulletin.description && <p className="text-gray-600 mb-4">{bulletin.description}</p>}
            {bulletin.images.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mb-4">
                {bulletin.images.map((img, i) => (
                  <img key={i} src={`http://localhost:3005${img}`} alt={`${bulletin.title} ${i}`} className="w-full h-48 object-cover rounded" />
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
              {bulletin.phoneNumber && <span>Phone: {bulletin.phoneNumber}</span>}
              {bulletin.date && <span>Date: {new Date(bulletin.date).toLocaleDateString()}</span>}
              {bulletin.time && <span>Time: {bulletin.time}</span>}
            </div>
          </div>
        ))}
        {loading && <div className="text-center py-4">Loading...</div>}
        {!hasMore && bulletins.length > 0 && <div className="text-center py-4 text-gray-500">No more bulletins</div>}
      </div>
    </div>
  );
}
