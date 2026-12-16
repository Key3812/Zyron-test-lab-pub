import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Home, Play, Search } from 'lucide-react';
import { INNOVA_TOC, findTopicMeta } from '../data/innovaCatalog.js';
import { generateDeterministicProblem } from '../data/innovaTemplates.js';
import { ThreeStage } from './three/ThreeStage.jsx';

export function TopicsCatalogView({
  activeTopicId,
  onSelectTopic,
  onLaunchTopic,
  ecoMode,
}) {
  const [query, setQuery] = useState('');
  const [hoveredTopicId, setHoveredTopicId] = useState(null);
  const hoverTimerRef = useRef(null);

  const activeMeta = useMemo(() => findTopicMeta(activeTopicId) || findTopicMeta(26), [activeTopicId]);

  const [openChapters, setOpenChapters] = useState(() => ({
    [activeMeta.chapterId]: true,
  }));

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const previewMeta = useMemo(
    () => findTopicMeta(hoveredTopicId || activeTopicId) || activeMeta,
    [hoveredTopicId, activeTopicId, activeMeta]
  );

  const previewProblem = useMemo(() => {
    const base = generateDeterministicProblem(previewMeta.id, 'orta');
    return {
      ...base,
      sceneVariant: previewMeta.id === 26 ? 0 : previewMeta.id % 7,
      simParams: {
        ...base.simParams,
        ...(previewMeta.sceneKey === 'orbital_3d'
          ? { planetName: 'Mars', R_km: 3390, h_km: 1200, g0: 3.71 }
          : {}),
      },
    };
  }, [previewMeta]);

  const orderedChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = INNOVA_TOC.map((chapter) => {
      const matchCh = chapter.title.toLowerCase().includes(q);
      const topics =
        !q || matchCh
          ? chapter.topics
          : chapter.topics.filter(
              (t) =>
                t.title.toLowerCase().includes(q) ||
                String(t.id).includes(q) ||
                String(t.page).includes(q)
            );
      return { ...chapter, topics };
    }).filter((ch) => ch.topics.length > 0);

    if (!q) {
      const idx = list.findIndex((c) => c.id === activeMeta.chapterId);
      if (idx > 0) {
        const [activeCh] = list.splice(idx, 1);
        list.unshift(activeCh);
      }
    }
    return list;
  }, [query, activeMeta.chapterId]);

  const toggleChapter = (chapterId) => {
    setOpenChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  const handleRowEnter = (topicId) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    // Wait 0.2s of intentional hover/focus before opening the 3D preview drawer
    hoverTimerRef.current = setTimeout(() => {
      setHoveredTopicId(topicId);
    }, 200);
  };

  const handleRowLeave = (topicId) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    setHoveredTopicId((prev) => (prev === topicId ? null : prev));
  };

  const handleRowClick = (topicId) => {
    const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches;
    if (isTouch && hoveredTopicId !== topicId) {
      setHoveredTopicId(topicId);
      onSelectTopic(topicId);
      return;
    }
    onSelectTopic(topicId);
    onLaunchTopic(topicId, 'quiz_10');
  };

  return (
    <div className="min-h-[calc(100vh-3.75rem)] relative bg-[#0B0817] overflow-hidden animate-window-prev">
      {/* Subtle warm cosmic rim accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -right-24 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -right-20 w-[420px] h-[420px] rounded-full bg-orange-500/10 blur-3xl"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5 relative z-10">
        {/* Breadcrumb + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400">
            <Home className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <span>›</span>
            <span className="text-amber-300 font-semibold">Mavzular</span>
            <span className="hidden sm:inline text-xs text-slate-500 ml-2">
              (Mavzu ustiga sichqoncha olib borsangiz 3D ko‘rinishi chiqadi)
            </span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Mavzu, raqam yoki bet (⌘K)..."
              className="w-full h-10 pl-9 pr-3 rounded-xl glass-pill text-xs sm:text-sm text-crisp placeholder:text-slate-500 focus:border-amber-400/70"
            />
          </div>
        </div>

        {/* Chapters & Topic Rows */}
        <div className="space-y-4">
          {orderedChapters.map((chapter) => {
            const isOpen = Boolean(query.trim()) || Boolean(openChapters[chapter.id]);

            return (
              <section key={chapter.id} className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => toggleChapter(chapter.id)}
                  className="w-full text-left glass-panel rounded-2xl px-5 py-3.5 flex items-center justify-between hover:border-amber-400/35 transition-colors"
                >
                  <span className="text-base sm:text-lg font-bold text-crisp">{chapter.title}</span>
                  <span className="flex items-center gap-2 text-xs font-mono text-slate-400">
                    <span>{chapter.topics.length} mavzu</span>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-amber-300" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-2.5">
                    {chapter.topics.map((topic) => {
                      const isHovered = hoveredTopicId === topic.id;
                      const isSelected = topic.id === activeTopicId;

                      return (
                        <div
                          key={topic.id}
                          onMouseEnter={() => handleRowEnter(topic.id)}
                          onMouseLeave={() => handleRowLeave(topic.id)}
                          onFocus={() => handleRowEnter(topic.id)}
                          onBlur={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget)) {
                              handleRowLeave(topic.id);
                            }
                          }}
                          className={`relative rounded-2xl overflow-hidden transition-[background-color,border-color,box-shadow] duration-300 ease-out border ${
                            isHovered
                              ? 'border-amber-400/60 bg-[#100B1E] shadow-2xl shadow-amber-950/20'
                              : isSelected
                                ? 'glass-pill border-amber-400/30 hover:border-amber-400/55'
                                : 'glass-pill hover:border-amber-400/40'
                          }`}
                        >
                          {/* Left content column with persistent header + smooth CSS Grid drawer */}
                          <div
                            className={`relative z-10 px-5 transition-[padding,width] duration-300 ease-out ${
                              isHovered ? 'py-5 sm:py-6 sm:w-[48%]' : 'py-3.5 w-full'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleRowClick(topic.id)}
                              className="w-full text-left flex items-center justify-between gap-3 group"
                            >
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`font-mono text-xs text-amber-300/90 transition-all duration-300 overflow-hidden ${
                                    isHovered ? 'max-h-5 opacity-100 mb-1' : 'max-h-0 opacity-0 mb-0'
                                  }`}
                                >
                                  {topic.id}-mavzu • {topic.page}-bet
                                </div>
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`font-mono text-xs text-amber-400/85 shrink-0 transition-opacity duration-200 ${
                                      isHovered ? 'hidden' : 'inline'
                                    }`}
                                  >
                                    {topic.id}.
                                  </span>
                                  <h3
                                    className={`font-semibold transition-all duration-300 ${
                                      isHovered
                                        ? 'text-lg sm:text-2xl font-bold text-crisp leading-snug'
                                        : 'text-sm sm:text-base text-slate-100 truncate group-hover:text-amber-200'
                                    }`}
                                  >
                                    {topic.title}
                                  </h3>
                                </div>
                              </div>

                              <div
                                className={`flex items-center gap-3 shrink-0 transition-all duration-200 ${
                                  isHovered ? 'opacity-0 translate-x-2 pointer-events-none w-0 overflow-hidden' : 'opacity-100'
                                }`}
                              >
                                <span className="text-xs font-mono text-slate-500">{topic.page}-bet</span>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300 transition-colors" />
                              </div>
                            </button>

                            <div className="topic-drawer" data-open={isHovered ? 'true' : 'false'}>
                              <div className="topic-drawer-inner">
                                <div
                                  className={`pt-5 sm:pt-6 pb-1 flex flex-wrap items-center gap-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    isHovered ? 'opacity-100 translate-y-0 delay-100' : 'opacity-0 translate-y-3'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => onLaunchTopic(topic.id, 'quiz_10')}
                                    className="interactive-press copper-cta px-6 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-lg shadow-amber-900/30"
                                  >
                                    <Play className="w-3.5 h-3.5" />
                                    <span>Boshlash</span>
                                  </button>
                                </div>

                                {/* Mobile-only 3D preview stacked cleanly inside drawer */}
                                {isHovered && (
                                  <div className="sm:hidden mt-3 h-40 relative rounded-xl overflow-hidden scene-slide-in pointer-events-none">
                                    <ThreeStage
                                      problem={previewProblem}
                                      answerState="idle"
                                      ecoMode={ecoMode}
                                      showPins={false}
                                      className="w-full h-full"
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Desktop: Right-side full-height 3D scene sliding & fading in on hover */}
                          <div
                            className={`hidden sm:block absolute inset-y-0 right-0 w-[56%] pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isHovered ? 'opacity-100 translate-x-0 scale-100' : 'opacity-0 translate-x-10 scale-95'
                            }`}
                          >
                            {isHovered && (
                              <div className="w-full h-full scene-slide-in">
                                <ThreeStage
                                  problem={previewProblem}
                                  answerState="idle"
                                  ecoMode={ecoMode}
                                  showPins={false}
                                  className="w-full h-full"
                                />
                              </div>
                            )}
                            <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#100B1E] to-transparent" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
