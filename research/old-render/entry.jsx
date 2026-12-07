import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import DocumentationView from '../old-repo/frontend/src/components/DocumentationView.js';
import '../old-repo/frontend/src/index.css';
const params = new URLSearchParams(location.search);
const settings = Object.assign({ showExtensions: true, horizontalLineWidth: 1, verticalLineWidth: 1, borderWidth: 1, borderRadius: 8,
  boldParts: { beforeDash: false, afterDash: true, brackets: false, extension: false }, exportPadding: 0 },
  params.get('settings') ? JSON.parse(params.get('settings')) : {});
const widths = Object.assign({ name: 530, size: 107, duration: 102 }, params.get('widths') ? JSON.parse(params.get('widths')) : {});
const files = JSON.parse(params.get('files'));
const currentPath = params.get('path') || 'C:\\Demo';
const indicator = params.get('indicator');
const r = document.documentElement.style;
r.setProperty('--name-width', widths.name + 'px'); r.setProperty('--size-width', widths.size + 'px'); r.setProperty('--duration-width', widths.duration + 'px');
r.setProperty('--border-width', settings.borderWidth + 'px'); r.setProperty('--border-radius', settings.borderRadius + 'px');
function App() {
  const ref = useRef(null);
  useEffect(() => {
    if (params.get('export') === '1') {
      const element = document.querySelector('.content-section');
      element.style.height = 'auto'; element.style.overflow = 'visible'; element.style.maxHeight = 'none';
      element.style.paddingBottom = `${settings.exportPadding}px`;
      element.querySelectorAll('.header-cell').forEach(h => { h.textContent = h.textContent.replace(/[↑↓]/, '').trim(); });
      if (indicator) {
        const fi = element.querySelector('.folder-info');
        const d = document.createElement('div'); d.className = 'filter-indicator';
        d.textContent = indicator === 'audio' ? 'קבצי שמע' : 'קבצי וידאו';
        fi.appendChild(d);
      }
      window.__ready = true;
    }
  }, []);
  return (
    <div className="app">
      <div className="sidebar"></div>
      <div className="main-content">
        <div className="content-wrapper">
          <div className="content-table-wrapper">
            <DocumentationView files={files} currentPath={currentPath} tableSettings={settings} selectedTypes={[]} />
          </div>
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App />);
