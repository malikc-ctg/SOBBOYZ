'use client';

import { useState } from 'react';
import { areaChecker, serviceAreas } from '@/content/site';

const RESIDENTIAL_CITIES = serviceAreas.residential.map((c) => c.toLowerCase());
const COMMERCIAL_ONLY_CITIES = [
  ...serviceAreas.commercial,
  ...serviceAreas.byProject,
]
  .map((c) => c.toLowerCase())
  .filter((c) => !RESIDENTIAL_CITIES.includes(c));

const RESIDENTIAL_FSA = [
  'L4T', 'L4V', 'L4W', 'L4X', 'L4Y', 'L4Z',
  'L5', 'L6', 'L7', 'L9T', 'L9W', 'L9V', 'L7K',
  'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M8', 'M9',
  'N1G', 'N1H', 'N1E', 'N1K', 'N1L',
];

const COMMERCIAL_FSA = [
  'L1S', 'L1T', 'L1V', 'L1W', 'L1X', 'L1Y',
  'L3P', 'L3R', 'L3S', 'L3T',
  'L4B', 'L4C', 'L4E', 'L4G', 'L4H', 'L4J', 'L4K', 'L4L', 'L4M', 'L4N', 'L4S',
  'L6B', 'L6C', 'L6E', 'L6G',
  'L8', 'L9A', 'L9B', 'L9C', 'L9G', 'L9H', 'L9K',
  'N1P', 'N1R', 'N1S', 'N1T', 'N2', 'N3C', 'N3E', 'N3H',
];

export function ServiceAreaChecker() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<'home' | 'b2b' | 'no' | null>(null);

  const check = () => {
    const raw = input.trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    const upper = raw.toUpperCase().replace(/\s+/g, '');

    const resCity = RESIDENTIAL_CITIES.some((c) => lower.includes(c));
    const resPostal = RESIDENTIAL_FSA.some((p) => upper.startsWith(p));
    if (resCity || resPostal) {
      setResult('home');
      return;
    }

    const b2bCity = COMMERCIAL_ONLY_CITIES.some((c) => lower.includes(c));
    const b2bPostal = COMMERCIAL_FSA.some((p) => upper.startsWith(p));
    if (b2bCity || b2bPostal) {
      setResult('b2b');
      return;
    }

    setResult('no');
  };

  return (
    <div className="checker">
      <div className="crow">
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setResult(null);
          }}
          placeholder={areaChecker.placeholder}
          onKeyDown={(e) => e.key === 'Enter' && check()}
        />
        <button className="btn cbtn" onClick={check}>
          {areaChecker.button}
        </button>
      </div>
      {result === 'home' && (
        <div className="cres yes">
          <b>{areaChecker.yesTitle}</b> {areaChecker.yesBody}
        </div>
      )}
      {result === 'b2b' && (
        <div className="cres yes">
          <b>{areaChecker.b2bTitle}</b> {areaChecker.b2bBody}
        </div>
      )}
      {result === 'no' && (
        <div className="cres no">
          <b>{areaChecker.noTitle}</b> {areaChecker.noBody}
        </div>
      )}
    </div>
  );
}
