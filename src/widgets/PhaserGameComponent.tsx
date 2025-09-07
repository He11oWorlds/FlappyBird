'use client';
import React, { useEffect, useRef } from 'react';
import gameConfig from './gameConfig';
import GameScene from './GameScene';
import * as Phaser from 'phaser';

let game: Phaser.Game | null = null;

const PhaserGameComponent: React.FC = () => {
  const gameContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!game && typeof window !== 'undefined' && gameContainerRef.current) {
      // Clone config, set scene
      const config = {
        ...gameConfig,
        scene: GameScene,
        parent: gameContainerRef.current,
      };
      game = new Phaser.Game(config);
    }
    return () => {
      if (game) {
        game.destroy(true);
        game = null;
      }
    };
  }, []);

  return (
    <div 
      ref={gameContainerRef} 
      className="w-full flex justify-center items-center bg-gradient-to-b from-blue-300 to-blue-100 rounded-lg shadow-lg"
      style={{ minHeight: '400px' }} 
    />
  );
};

export default PhaserGameComponent;