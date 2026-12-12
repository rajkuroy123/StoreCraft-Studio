import React, { useState } from 'react';
import { Download, ShieldCheck, Star } from 'lucide-react';
import { AppListingMeta, SlideConfig } from '../types';
import { SlideCanvas } from './SlideCanvas';

interface StoreListingPreviewProps {
  slides: SlideConfig[];
  width: number;
  height: number;
  panoramicBg: boolean;
  appMeta: AppListingMeta;
  onUpdateMeta: (patch: Partial<AppListingMeta>) => void;
  onSelectSlide: (slideId: string) => void;
}

export const StoreListingPreview: React.FC<StoreListingPreviewProps> = ({
  slides,
  width,
  height,
  panoramicBg,
  appMeta,
  onUpdateMeta,
  onSelectSlide,
}) => {
  const [storeTab, setStoreTab] = useState<'app_store' | 'play_store'>('app_store');

  return (
    <div className="apple-store-preview">
      <div className="store-preview-bar">
        <div className="apple-segmented-control compact">
          <div
            className="segmented-thumb"
            style={{
              width: 'calc((100% - 6px) / 2)',
              transform: `translateX(${storeTab === 'app_store' ? 0 : 100}%)`,
            }}
          />
          <button
            className={storeTab === 'app_store' ? 'active' : ''}
            onClick={() => setStoreTab('app_store')}
          >
            App Store
          </button>
          <button
            className={storeTab === 'play_store' ? 'active' : ''}
            onClick={() => setStoreTab('play_store')}
          >
            Google Play
          </button>
        </div>

        <div className="store-inline-fields">
          <input
            type="text"
            className="apple-input compact"
            value={appMeta.name}
            onChange={(e) => onUpdateMeta({ name: e.target.value })}
            placeholder="App Name"
            aria-label="App Name"
          />
          <input
            type="text"
            className="apple-input compact"
            value={appMeta.developer}
            onChange={(e) => onUpdateMeta({ developer: e.target.value })}
            placeholder="Developer"
            aria-label="Developer"
          />
          <input
            type="text"
            className="apple-input compact"
            value={appMeta.tagline}
            onChange={(e) => onUpdateMeta({ tagline: e.target.value })}
            placeholder="Subtitle"
            aria-label="Subtitle"
          />
        </div>
      </div>

      <div className={`store-page-sheet ${storeTab}`}>
        <div className="store-page-head">
          <div className="store-page-icon">
            <span>{appMeta.name.slice(0, 1).toUpperCase() || 'A'}</span>
          </div>
          <div className="store-page-title">
            <h2>{appMeta.name || 'App Name'}</h2>
            <p className="store-page-sub">{appMeta.tagline}</p>
            <p className="store-page-dev">{appMeta.developer}</p>
            <div className="store-page-actions">
              <button className="store-get-btn">
                {storeTab === 'app_store' ? 'GET' : 'Install'}
              </button>
              <span className="store-iap-note">
                {storeTab === 'app_store'
                  ? 'In-App Purchases'
                  : 'Contains ads · In-app purchases'}
              </span>
            </div>
          </div>
        </div>

        <div className="store-page-metrics">
          <div className="store-metric">
            <strong>
              {appMeta.rating} <Star size={12} fill="currentColor" />
            </strong>
            <span>{appMeta.reviewsCount} Ratings</span>
          </div>
          <div className="store-metric">
            <strong>{appMeta.ageRating}</strong>
            <span>Age</span>
          </div>
          <div className="store-metric">
            <strong>#1</strong>
            <span>{appMeta.category}</span>
          </div>
          <div className="store-metric">
            <strong>
              {storeTab === 'app_store' ? (
                <ShieldCheck size={15} />
              ) : (
                <Download size={15} />
              )}
            </strong>
            <span>{storeTab === 'app_store' ? 'Verified' : '10M+'}</span>
          </div>
        </div>

        <div className="store-preview-heading">
          {storeTab === 'app_store' ? 'Preview' : 'About this app'}
        </div>

        <div className="store-carousel-track">
          {slides.map((s, idx) => (
            <div
              key={s.id}
              className="store-carousel-card"
              onClick={() => onSelectSlide(s.id)}
              title={`Edit "${s.label}"`}
            >
              <SlideCanvas
                slide={s}
                width={width}
                height={height}
                slideIndex={idx}
                totalSlides={slides.length}
                panoramicBg={panoramicBg}
                maxRenderWidth={480}
                className="store-carousel-img"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
