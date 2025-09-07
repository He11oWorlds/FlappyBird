'use client';

import React, { useEffect, useState } from 'react';
import FlappyBirdGame from '@/components/FlappyBirdGame';
import { sdk } from '@farcaster/miniapp-sdk';

export default function Page(): React.ReactElement {
  const [weather, setWeather] = useState<string>('');

  useEffect(() => {
    (async () => {
      try {
        await new Promise(r => setTimeout(r, 100));
        if (document.readyState !== 'complete') {
          await new Promise<void>(resolve => {
            if (document.readyState === 'complete') return resolve();
            window.addEventListener('load', () => resolve(), { once: true });
          });
        }
        await sdk.actions.ready();
        console.log('Farcaster SDK ready');
      } catch (e) {
        console.error('Farcaster init failed once, retrying…', e);
        setTimeout(async () => {
          try { await sdk.actions.ready(); } catch (e2) { console.error('retry failed', e2); }
        }, 1000);
      }
    })();
  }, []);

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-400 via-sky-300 to-green-200 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto pt-8">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-4xl sm:text-6xl font-bold text-white mb-2 drop-shadow-lg">
            🐦 Flappy Bird
          </h1>
          <p className="text-lg sm:text-xl text-blue-900 font-medium">
            Tap or press SPACE to keep the bird flying!
          </p>
        </div>

        {/* Game Card */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 shadow-2xl border border-white/20">
          <div className="flex justify-center">
            <FlappyBirdGame onWeatherChange={setWeather} />
          </div>

          {/* Weather pill under canvas */}
          {weather && (
            <div className="mt-4 flex justify-center">
              <span className="inline-flex items-center rounded-full bg-white/70 text-blue-900 px-3 py-1 text-sm font-medium shadow border border-white/40">
                Current Weather: <span className="ml-1">{weather}</span>
              </span>
            </div>
          )}
        </div>

        {/* How to Play */}
        <div className="mt-8 bg-white/20 backdrop-blur-sm rounded-lg p-6 shadow-lg">
          <h2 className="text-2xl font-bold text-white mb-4 text-center">How to Play</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-blue-900">
            <div className="bg-white/30 rounded-lg p-4">
              <h3 className="font-semibold text-lg mb-2">🎮 Desktop Controls</h3>
              <ul className="space-y-1">
                <li>• <strong>SPACEBAR</strong> — Make the bird jump</li>
                <li>• <strong>MOUSE CLICK</strong> — Make the bird jump</li>
              </ul>
            </div>
            <div className="bg-white/30 rounded-lg p-4">
              <h3 className="font-semibold text-lg mb-2">📱 Mobile Controls</h3>
              <ul className="space-y-1">
                <li>• <strong>TAP SCREEN</strong> — Make the bird jump</li>
                <li>• Works on all touch devices</li>
              </ul>
            </div>
          </div>
          <div className="mt-4 bg-white/30 rounded-lg p-4">
            <h3 className="font-semibold text-lg mb-2 text-blue-900">🎯 Game Rules</h3>
            <ul className="space-y-1 text-blue-900">
              <li>• Keep the bird flying by tapping or pressing SPACE</li>
              <li>• Avoid hitting the green pipes</li>
              <li>• Score points by flying through pipe gaps</li>
              <li>• Try to beat your high score!</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center mt-8 text-blue-800 text-sm">
          Built with HTML5 Canvas • Responsive Design • Touch Friendly
        </p>
      </div>
    </main>
  );
}
