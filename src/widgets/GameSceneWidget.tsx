'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import PhaserGameComponent only on client
const PhaserGameComponent = dynamic(() => import('./PhaserGameComponent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 flex items-center justify-center bg-gradient-to-b from-blue-300 to-blue-100 rounded-lg shadow-lg">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-500 mx-auto mb-4"></div>
        <p className="text-blue-800 font-semibold text-lg">Loading Flappy Bird...</p>
      </div>
    </div>
  ),
});

const GameSceneWidget: React.FC = () => {
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => { 
    setIsClient(true); 
  }, []);
  
  if (!isClient) {
    return (
      <div className="w-full h-96 flex items-center justify-center bg-gradient-to-b from-blue-300 to-blue-100 rounded-lg shadow-lg">
        <div className="text-center">
          <div className="animate-pulse">
            <div className="w-16 h-16 bg-yellow-400 rounded-full mx-auto mb-4"></div>
          </div>
          <p className="text-blue-800 font-semibold text-lg">Initializing Game...</p>
        </div>
      </div>
    );
  }
  
  return <PhaserGameComponent />;
};

export default GameSceneWidget;