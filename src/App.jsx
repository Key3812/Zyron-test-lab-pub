import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DIFFICULTIES, findTopicMeta } from './data/innovaCatalog.js';
import { generateSession } from './services/aiGenerator.js';
import {
  fetchGlobalLeaderboard,
  fetchOrCreateProfile,
  getLocalUser,
  isSupabaseConfigured,
  saveLocalLeaderboardEntry,
  setLocalUser,
  supabase,
  updateProfileScore,
} from './services/supabaseClient.js';
import { TopNavBar } from './components/TopNavBar.jsx';
import { TopicsCatalogView } from './components/TopicsCatalogView.jsx';
import { SpatialTestView } from './components/SpatialTestView.jsx';
import { SpatialOpenLabView } from './components/SpatialOpenLabView.jsx';
import { LabErrorBoundary } from './components/LabErrorBoundary.jsx';
import { LessonIntroView } from './components/LessonIntroView.jsx';
import { TeacherBoardView } from './components/TeacherBoardView.jsx';
import { mergeCompletedTopics, markTopicComplete } from './data/progressStore.js';
import {
  DEV_UNLOCK_STORAGE_KEY,
  getLabAccessSummary,
} from './data/labAccess.js';
import { SolarSystemSandboxView } from './components/SolarSystemSandboxView.jsx';
import { AuthDialog } from './components/AuthDialog.jsx';
import { LeaderboardDialog } from './components/LeaderboardDialog.jsx';
import { WelcomePage } from './components/WelcomePage.jsx';

export default function App() {
  const [activeView, setActiveView] = useState(
    () => (window.localStorage.getItem('innova-welcome-seen') === 'true' ? 'catalog' : 'welcome')
  );
  const [topicId, setTopicId] = useState(26);
  const [difficulty, setDifficulty] = useState('orta');
  const [ecoMode, setEcoMode] = useState(() => (window.devicePixelRatio || 1) <= 1 && navigator.hardwareConcurrency <= 4);

  // Quiz 10-question session state
  const [quizProblems, setQuizProblems] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizResults, setQuizResults] = useState([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [selectedLetters, setSelectedLetters] = useState({});

  // Open Lab state
  const [openLab, setOpenLab] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [introTopicId, setIntroTopicId] = useState(topicId);
  const [teacherMode, setTeacherMode] = useState(false);
  const [completedTopics, setCompletedTopics] = useState(() => mergeCompletedTopics(null));

  // Developer/tester "Unlock All" — barcha mavzu va assetlarni bitta bosishda ochadi,
  // o'qituvchi profiliga o'tish shart emas. Holat localStorage'da saqlanadi.
  const [developerUnlock, setDeveloperUnlock] = useState(() => {
    try {
      return window.localStorage.getItem(DEV_UNLOCK_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const toggleDeveloperUnlock = useCallback(() => {
    setDeveloperUnlock((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DEV_UNLOCK_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // storage mavjud emas — o'zgartirishni baribir qo'llaymiz
      }
      return next;
    });
  }, []);

  const labAccess = useMemo(
    () => getLabAccessSummary({ completedTopics, isTeacher: teacherMode, developerUnlock }),
    [completedTopics, teacherMode, developerUnlock]
  );

  // Auth & Leaderboard state
  const [userProfile, setUserProfile] = useState(() => getLocalUser());
  const [leaderboard, setLeaderboard] = useState([]);
  const [isRefreshingBoard, setIsRefreshingBoard] = useState(false);
  const [scorePopup, setScorePopup] = useState(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  const stageControlsRef = useRef(null);
  const topicMeta = useMemo(() => findTopicMeta(topicId) || findTopicMeta(26), [topicId]);
  const introMeta = useMemo(() => findTopicMeta(introTopicId) || topicMeta, [introTopicId, topicMeta]);
  const currentProblem = quizProblems[quizIndex] || null;
  const currentSelected = selectedLetters[quizIndex] || null;

  useEffect(() => {
    setCompletedTopics(mergeCompletedTopics(userProfile));
  }, [userProfile]);

  useEffect(() => {
    if (quizFinished && topicId) setCompletedTopics(markTopicComplete(topicId));
  }, [quizFinished, topicId]);

  const refreshLeaderboard = useCallback(async () => {
    setIsRefreshingBoard(true);
    try {
      const rows = await fetchGlobalLeaderboard();
      setLeaderboard(rows);
    } finally {
      setIsRefreshingBoard(false);
    }
  }, []);

  // Initialize Auth & Leaderboard
  useEffect(() => {
    let channel = null;

    const initAuth = async () => {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user) {
          const prof = await fetchOrCreateProfile(data.session.user);
          setUserProfile(prof);
          setIsAuthOpen(false);
        }

        const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (session?.user) {
            const prof = await fetchOrCreateProfile(session.user);
            setUserProfile(prof);
            setIsAuthOpen(false);
            refreshLeaderboard();
          } else {
            setUserProfile(null);
            if (event === 'SIGNED_OUT') setIsAuthOpen(true);
          }
        });

        channel = supabase
          .channel('public:profiles')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
            refreshLeaderboard();
          })
          .subscribe();

        return () => sub?.subscription?.unsubscribe();
      }

      const local = getLocalUser();
      if (local) {
        setUserProfile(local);
        saveLocalLeaderboardEntry(local);
      }
      return undefined;
    };

    initAuth();
    refreshLeaderboard();

    return () => {
      if (channel && supabase) supabase.removeChannel(channel);
    };
  }, [refreshLeaderboard]);

  const loadSession = useCallback(async (targetTopicId, targetDifficulty, targetMode) => {
    setIsGenerating(true);

    try {
      const mode = targetMode === 'open_lab' ? 'open_lab' : 'quiz_10';
      const res = await generateSession({
        topicId: targetTopicId,
        difficulty: targetDifficulty,
        mode,
      });

      if (mode === 'open_lab') {
        setOpenLab(res.lab);
      } else {
        setQuizProblems(res.problems || []);
        setQuizIndex(0);
        setQuizResults([]);
        setQuizFinished(false);
        setSelectedLetters({});
      }
    } finally {
      setIsGenerating(false);
    }
  }, []);

  useEffect(() => {
    loadSession(26, 'orta', 'quiz_10');
  }, [loadSession]);

  // ⌘K / Ctrl+K shortcut to jump to Mavzular catalog
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveView((v) => (v === 'catalog' ? 'quiz_10' : 'catalog'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const recordScore = useCallback(
    async ({ scoreDelta, solvedDelta, correctDelta }) => {
      if (scoreDelta > 0) setScorePopup({ key: Date.now(), points: scoreDelta });
      if (!userProfile) return;

      const updatedLocal = {
        ...userProfile,
        total_score: (userProfile.total_score || 0) + scoreDelta,
        solved_count: (userProfile.solved_count || 0) + solvedDelta,
        correct_count: (userProfile.correct_count || 0) + correctDelta,
      };
      setUserProfile(updatedLocal);

      if (isSupabaseConfigured && supabase) {
        const remote = await updateProfileScore(userProfile.id, { scoreDelta, solvedDelta, correctDelta });
        if (remote) setUserProfile(remote);
      } else {
        setLocalUser(updatedLocal);
        saveLocalLeaderboardEntry(updatedLocal);
      }
      refreshLeaderboard();
    },
    [userProfile, refreshLeaderboard]
  );

  const handleSelectOption = useCallback(
    (letter) => {
      if (currentSelected || !currentProblem || isGenerating) return;
      setSelectedLetters((prev) => ({ ...prev, [quizIndex]: letter }));

      const isCorrect = letter === currentProblem.correctLetter;
      const diffMeta = DIFFICULTIES.find((d) => d.id === currentProblem.difficulty) || DIFFICULTIES[1];
      const delta = isCorrect ? diffMeta.points : 0;

      setQuizResults((prev) => {
        const next = [...prev];
        next[quizIndex] = { index: quizIndex + 1, isCorrect, pointsEarned: delta };
        return next;
      });

      recordScore({ scoreDelta: delta, solvedDelta: 1, correctDelta: isCorrect ? 1 : 0 });
    },
    [currentSelected, currentProblem, isGenerating, quizIndex, recordScore]
  );

  const handleNextQuestion = () => {
    if (quizIndex + 1 < quizProblems.length) {
      setQuizIndex((i) => i + 1);
    } else {
      setQuizFinished(true);
    }
  };

  const handleRetryMissed = () => {
    const remaining = quizProblems.filter((_p, idx) => !quizResults[idx]?.isCorrect);
    if (!remaining.length) {
      loadSession(topicId, difficulty, 'quiz_10');
      return;
    }
    setQuizProblems(remaining);
    setQuizIndex(0);
    setQuizResults([]);
    setSelectedLetters({});
    setQuizFinished(false);
  };

  const handlePrevQuestion = () => {
    setQuizIndex((i) => Math.max(0, i - 1));
  };

  const handleLaunchTopic = (newTopicId, viewMode) => {
    setTopicId(newTopicId);
    if (viewMode === 'quiz_10') {
      // Har darsdan oldin nazariy kiritish (3D animatsiya + formula) ochiladi.
      setIntroTopicId(newTopicId);
      setActiveView('intro');
      return;
    }
    setActiveView(viewMode);
    if (viewMode === 'open_lab') loadSession(newTopicId, difficulty, 'open_lab');
    else loadSession(newTopicId, difficulty, 'quiz_10');
  };

  const handleStartPractice = () => {
    loadSession(introTopicId, difficulty, 'quiz_10');
    setActiveView('quiz_10');
  };

  const handleOpenTeacherLab = () => {
    setTeacherMode(true);
    loadSession(topicId, difficulty, 'open_lab');
    setActiveView('open_lab');
  };

  const handleChangeView = (view) => {
    setActiveView(view);
    if (view === 'open_lab') {
      if (activeView !== 'teacher') setTeacherMode(false);
      if (!openLab || openLab.topicId !== topicId) {
        loadSession(topicId, difficulty, 'open_lab');
      }
    } else if ((view === 'quiz_10' || view === 'teacher') && (!currentProblem || currentProblem.topicId !== topicId)) {
      loadSession(topicId, difficulty, 'quiz_10');
    }
  };

  const handleLocalAuth = (profile) => {
    setLocalUser(profile);
    saveLocalLeaderboardEntry(profile);
    setUserProfile(profile);
    setIsAuthOpen(false);
    refreshLeaderboard();
  };

  const handleWelcomeAction = (action) => {
    window.localStorage.setItem('innova-welcome-seen', 'true');
    setActiveView('catalog');
    if (action === 'signin') setIsAuthOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0817] text-crisp antialiased selection:bg-amber-500/30">
      <TopNavBar
        topicMeta={topicMeta}
        activeView={activeView}
        onChangeView={handleChangeView}
        difficulty={difficulty}
        onSelectDifficulty={(diff) => {
          setDifficulty(diff);
          if (activeView === 'open_lab') loadSession(topicId, diff, 'open_lab');
          else if (activeView !== 'catalog') loadSession(topicId, diff, 'quiz_10');
        }}
        ecoMode={ecoMode}
        onToggleEco={() => setEcoMode((e) => !e)}
        isPlaying={isPlaying}
        onTogglePlay={() => {
          const next = stageControlsRef.current?.togglePlay?.();
          if (typeof next === 'boolean') setIsPlaying(next);
        }}
        userProfile={userProfile}
        scorePopup={scorePopup}
        onOpenLeaderboard={() => {
          refreshLeaderboard();
          setIsLeaderboardOpen(true);
        }}
        onOpenAuth={() => setIsAuthOpen(true)}
        developerUnlock={developerUnlock}
        onToggleDeveloperUnlock={toggleDeveloperUnlock}
        labAccess={labAccess}
      />

      <main className="flex-1">
        {activeView === 'welcome' && (
          <WelcomePage
            onStart={() => handleWelcomeAction('start')}
            onSignIn={() => handleWelcomeAction('signin')}
          />
        )}

        {activeView === 'catalog' && (
          <TopicsCatalogView
            activeTopicId={topicId}
            onSelectTopic={(id) => setTopicId(id)}
            onLaunchTopic={handleLaunchTopic}
            ecoMode={ecoMode}
          />
        )}

        {activeView === 'intro' && (
          <LessonIntroView
            topicMeta={introMeta}
            ecoMode={ecoMode}
            onBack={() => setActiveView('catalog')}
            onStartPractice={handleStartPractice}
          />
        )}

        {activeView === 'quiz_10' && (
          <SpatialTestView
            topicMeta={topicMeta}
            problems={quizProblems}
            quizIndex={quizIndex}
            quizResults={quizResults}
            quizFinished={quizFinished}
            selectedLetter={currentSelected}
            selectedLetters={selectedLetters}
            isGenerating={isGenerating}
            ecoMode={ecoMode}
            onSelectOption={handleSelectOption}
            onPrevQuestion={handlePrevQuestion}
            onNextQuestion={handleNextQuestion}
            onRestart={() => loadSession(topicId, difficulty, 'quiz_10')}
            onRetryMissed={handleRetryMissed}
            onBackToTopics={() => setActiveView('catalog')}
            onNextTopic={(nextId) => handleLaunchTopic(nextId, 'quiz_10')}
            onOpenLab={() => handleLaunchTopic(topicId, 'open_lab')}
            stageControlsRef={stageControlsRef}
          />
        )}

        {activeView === 'open_lab' && (
          <LabErrorBoundary onBack={() => handleChangeView('catalog')}>
            <SpatialOpenLabView
              lab={openLab}
              isLoading={isGenerating}
              ecoMode={ecoMode}
              completedTopics={completedTopics}
              isTeacher={teacherMode || Boolean(userProfile?.role === 'teacher')}
              developerUnlock={developerUnlock}
              onToggleDeveloperUnlock={toggleDeveloperUnlock}
              labAccess={labAccess}
              onNextLab={() => loadSession(topicId, difficulty, 'open_lab')}
              onLabSolved={(pts) => recordScore({ scoreDelta: pts, solvedDelta: 1, correctDelta: 1 })}
              onGoToTopic={(id) => handleLaunchTopic(id, 'intro')}
            />
          </LabErrorBoundary>
        )}

        {activeView === 'teacher' && (
          <TeacherBoardView
            topicMeta={topicMeta}
            problem={currentProblem}
            ecoMode={ecoMode}
            onSelectTopic={(newId) => {
              setTopicId(newId);
              loadSession(newId, difficulty, 'quiz_10');
            }}
            onBackToTopics={() => setActiveView('catalog')}
            onSwitchToStudent={() => handleChangeView('quiz_10')}
            onOpenTeacherLab={handleOpenTeacherLab}
          />
        )}

        {activeView === 'solar_system' && (
          <SolarSystemSandboxView
            onBackToTopics={() => setActiveView('catalog')}
            ecoMode={ecoMode}
            profileId={userProfile?.id || 'guest'}
            onChallengeComplete={({ scoreDelta, solvedDelta, correctDelta }) =>
              recordScore({ scoreDelta, solvedDelta, correctDelta })
            }
          />
        )}
      </main>

      <AuthDialog
        isOpen={isAuthOpen}
        userProfile={userProfile}
        onLocalAuth={handleLocalAuth}
        onClose={() => setIsAuthOpen(false)}
      />

      <LeaderboardDialog
        isOpen={isLeaderboardOpen}
        entries={leaderboard}
        currentUserId={userProfile?.id}
        onRefresh={refreshLeaderboard}
        isRefreshing={isRefreshingBoard}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
}
