'use client';

import { useEffect, useState } from 'react';
import { api } from '@legacy/lib/api';
import { cacheResult, isNetworkFailure, readResult } from '@legacy/lib/offline';
import { useSearchParams } from '@legacy/lib/router';
import { useApp } from '@legacy/components/AppFrame';
import Analyze from '@legacy/pages/Analyze';
import Result from '@legacy/pages/Result';

/**
 * One route, two screens. A stored analysis opens as ?id=, so history can
 * link to it and a reload keeps the same analysis open. ?revisit=id opens
 * Analyze with that row's dilemma and context already filled — a new run,
 * not an edit of the old one.
 */
export default function AnalyzeOrResult() {
  const { meta } = useApp();
  const [params, setParams] = useSearchParams();
  const id = params.get('id');
  const revisitId = params.get('revisit');
  const [result, setResult] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!id) { setResult(null); setLoadError(''); return; }
    let alive = true;
    setLoadError('');
    api.get(`/api/history/${id}`)
      .then((a) => {
        if (!alive) return;
        cacheResult(a);
        setResult(a);
      })
      .catch((err) => {
        if (!alive) return;
        const cached = readResult(id);
        if (cached && isNetworkFailure(err)) { setResult(cached); return; }
        setLoadError(err.message || 'تحلیل یافت نشد.');
      });
    return () => { alive = false; };
  }, [id]);

  const clear = () => { setResult(null); setLoadError(''); setParams({}, { replace: true }); };
  const revisit = (analysisId) => setParams({ revisit: String(analysisId) });

  // The actions on the result page each change one part of this row. Merging
  // their patch here keeps the star, the published badge and the reflection in
  // step without refetching a twenty-six-section document.
  const patch = (fields) => {
    setResult((r) => {
      if (!r) return r;
      const next = { ...r, ...fields };
      cacheResult(next);
      return next;
    });
  };

  if (id && result) {
    return <Result analysis={result} meta={meta} onNew={clear}
                   onRevisit={() => revisit(result.id)} onUpdated={patch} />;
  }
  if (id && loadError) {
    return (
      <div className="mx-auto max-w-xl px-5 py-10 text-center">
        <p className="text-destructive mb-4 text-sm">{loadError}</p>
        <button type="button" onClick={clear} className="text-primary text-sm font-medium">
          تحلیل تازه
        </button>
      </div>
    );
  }
  if (id) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <span className="border-border border-t-primary size-5 animate-spin rounded-full border-2" />
      </div>
    );
  }
  return (
    <Analyze
      revisitId={revisitId}
      onRevisitLoaded={() => { if (revisitId) setParams({}, { replace: true }); }}
      onDone={(r) => setParams({ id: String(r.analysisId) })}
    />
  );
}
