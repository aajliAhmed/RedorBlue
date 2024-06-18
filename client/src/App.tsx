import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { GameSettings, GameStateSnapshot, SessionInfo, VoteChoice } from './types';
import { clearSession, getSocket, loadSavedSession, saveSession } from './lib/socket';
import { sound } from './lib/sound';
import { AmbientBackground, type AmbientMood } from './components/AmbientBackground';
import { Header } from './components/Header';
import { RulesModal } from './components/RulesModal';
import { JoinCreateModal } from './components/JoinCreateModal';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { CountdownOverlay } from './components/CountdownOverlay';
import { HomeScreen } from './screens/HomeScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { VotingScreen } from './screens/VotingScreen';
import { RevealResultsScreen } from './screens/RevealResultsScreen';
import { EndScreen } from './screens/EndScreen';

export function App() {
  const [connected, setConnected] = useState(false);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [gameState, setGameState] = useState<GameStateSnapshot | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);

  const [modalMode, setModalMode] = useState<'create' | 'join' | null>(null);
  const [initialJoinCode, setInitialJoinCode] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [submittingVote, setSubmittingVote] = useState(false);

  const [hoverChoice, setHoverChoice] = useState<VoteChoice | null>(null);
  const [votingUrgent, setVotingUrgent] = useState(false);

  const toastCounterRef = useRef(0);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = String(++toastCounterRef.current);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Read ?code= invite param from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code');
    if (codeParam) {
      setInitialJoinCode(codeParam.toUpperCase());
      setModalMode('join');
    }
  }, []);

  // Connect Socket.IO & register listeners
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setConnected(true);
      const saved = loadSavedSession();
      if (saved) {
        socket.emit(
          'reconnect_room',
          { code: saved.gameCode, sessionToken: saved.sessionToken },
          (res) => {
            if (res.ok && res.data) {
              setSession(res.data.session);
              setGameState(res.data.state);
              setServerOffsetMs(res.data.state.serverNow - Date.now());
              saveSession(res.data.session);
            } else {
              clearSession();
              setSession(null);
              setGameState(null);
            }
          }
        );
      }
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onSyncTime = (payload: { serverNow: number }) => {
      setServerOffsetMs(payload.serverNow - Date.now());
    };

    const onGameState = (state: GameStateSnapshot) => {
      setGameState(state);
      setServerOffsetMs(state.serverNow - Date.now());
    };

    const onPlayerJoined = (payload: { name: string }) => {
      sound.playJoin();
      notify(`${payload.name} a rejoint la salle.`, 'info');
    };

    const onPlayerLeft = (payload: { name: string; reason: 'left' | 'kicked' | 'timeout' }) => {
      if (payload.reason === 'kicked') {
        notify(`${payload.name} a été exclu.`, 'info');
      } else {
        notify(`${payload.name} a quitté la salle.`, 'info');
      }
    };

    const onKicked = (payload: { reason: string }) => {
      clearSession();
      setSession(null);
      setGameState(null);
      notify(payload.reason, 'error');
    };

    const onGameError = (payload: { message: string }) => {
      notify(payload.message, 'error');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('sync_time', onSyncTime);
    socket.on('game_state', onGameState);
    socket.on('player_joined', onPlayerJoined);
    socket.on('player_left', onPlayerLeft);
    socket.on('kicked', onKicked);
    socket.on('game_error', onGameError);

    if (socket.connected) onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('sync_time', onSyncTime);
      socket.off('game_state', onGameState);
      socket.off('player_joined', onPlayerJoined);
      socket.off('player_left', onPlayerLeft);
      socket.off('kicked', onKicked);
      socket.off('game_error', onGameError);
    };
  }, [notify]);

  const handleToggleMute = () => {
    setMuted(sound.toggleMute());
  };

  const handleCreateRoom = (playerName: string, settings: GameSettings) => {
    setModalLoading(true);
    setModalError(null);
    getSocket().emit('create_room', { playerName, settings }, (res) => {
      setModalLoading(false);
      if (res.ok && res.data) {
        saveSession(res.data.session);
        setSession(res.data.session);
        setGameState(res.data.state);
        setServerOffsetMs(res.data.state.serverNow - Date.now());
        setModalMode(null);
        sound.playJoin();
        notify(`Salle ${res.data.session.gameCode} créée.`, 'success');
      } else {
        setModalError(res.error ?? 'Impossible de créer la salle.');
      }
    });
  };

  const handleJoinRoom = (code: string, playerName: string) => {
    setModalLoading(true);
    setModalError(null);
    getSocket().emit('join_room', { code, playerName }, (res) => {
      setModalLoading(false);
      if (res.ok && res.data) {
        saveSession(res.data.session);
        setSession(res.data.session);
        setGameState(res.data.state);
        setServerOffsetMs(res.data.state.serverNow - Date.now());
        setModalMode(null);
        // Clean URL invite param
        if (window.location.search) {
          window.history.replaceState({}, '', window.location.pathname);
        }
        sound.playJoin();
        notify(`Connecté à la salle ${res.data.session.gameCode}.`, 'success');
      } else {
        setModalError(res.error ?? 'Impossible de rejoindre cette salle.');
      }
    });
  };

  const handleLeaveRoom = () => {
    getSocket().emit('leave_room', () => {
      clearSession();
      setSession(null);
      setGameState(null);
      setHoverChoice(null);
      setVotingUrgent(false);
    });
  };

  const handleToggleReady = () => {
    getSocket().emit('toggle_ready', {}, (res) => {
      if (res && !res.ok && res.error) notify(res.error, 'error');
    });
  };

  const handleUpdateSettings = (settings: Partial<GameSettings>) => {
    getSocket().emit('update_settings', settings, (res) => {
      if (res && !res.ok && res.error) notify(res.error, 'error');
    });
  };

  const handleKickPlayer = (targetPlayerId: string) => {
    getSocket().emit('kick_player', { targetPlayerId }, (res) => {
      if (res && !res.ok && res.error) notify(res.error, 'error');
    });
  };

  const handleStartGame = () => {
    getSocket().emit('start_game', (res) => {
      if (res && !res.ok && res.error) notify(res.error, 'error');
    });
  };

  const handleSubmitVote = (choice: VoteChoice) => {
    setSubmittingVote(true);
    getSocket().emit('submit_vote', { choice }, (res) => {
      setSubmittingVote(false);
      if (res && res.ok) {
        sound.playVoteLock(choice);
        setHoverChoice(null);
        notify(`Vote ${choice} verrouillé définitivement.`, 'success');
      } else {
        notify(res?.error ?? 'Vote refusé.', 'error');
      }
    });
  };

  const handleNextRound = () => {
    getSocket().emit('next_round', (res) => {
      if (res && !res.ok && res.error) notify(res.error, 'error');
    });
  };

  const handleEndGame = () => {
    getSocket().emit('end_game', (res) => {
      if (res && !res.ok && res.error) notify(res.error, 'error');
    });
  };

  const handleRestartGame = () => {
    getSocket().emit('restart_game', (res) => {
      if (res && !res.ok && res.error) notify(res.error, 'error');
    });
  };

  const ambientMood: AmbientMood = useMemo(() => {
    if (!gameState) return 'neutral';
    if (gameState.phase === 'VOTING') {
      if (hoverChoice === 'RED') return 'red';
      if (hoverChoice === 'BLUE') return 'blue';
      if (votingUrgent) return 'tension';
      return 'neutral';
    }
    if (gameState.phase === 'RESULTS' || gameState.phase === 'REVEAL') {
      if (gameState.latestResult?.scenario === 'COLLECTIVE_VICTORY') return 'victory';
      if (gameState.latestResult?.scenario === 'RED_MAJORITY_KILL') return 'elimination';
      return 'red';
    }
    if (gameState.phase === 'ENDED') {
      return gameState.aliveCount > 0 ? 'victory' : 'elimination';
    }
    return 'neutral';
  }, [gameState, hoverChoice, votingUrgent]);

  const inRoom = Boolean(gameState && session);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#09090B] text-zinc-100">
      <AmbientBackground mood={ambientMood} />

      <Header
        roomCode={gameState?.code ?? null}
        connected={connected}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenRules={() => setRulesOpen(true)}
        onLeave={inRoom ? handleLeaveRoom : undefined}
        showBrand={inRoom}
      />

      <AnimatePresence mode="wait">
        {!inRoom || !gameState || !session ? (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <HomeScreen
              onCreateClick={() => {
                setModalError(null);
                setModalMode('create');
              }}
              onJoinClick={() => {
                setModalError(null);
                setModalMode('join');
              }}
              onOpenRules={() => setRulesOpen(true)}
            />
          </motion.div>
        ) : gameState.phase === 'LOBBY' ? (
          <motion.div
            key="lobby"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <LobbyScreen
              state={gameState}
              myPlayerId={session.playerId}
              onToggleReady={handleToggleReady}
              onStartGame={handleStartGame}
              onUpdateSettings={handleUpdateSettings}
              onKickPlayer={handleKickPlayer}
              onNotify={notify}
            />
          </motion.div>
        ) : gameState.phase === 'VOTING' ? (
          <motion.div
            key={`voting-${gameState.currentRound}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <VotingScreen
              state={gameState}
              myPlayerId={session.playerId}
              serverOffsetMs={serverOffsetMs}
              submittingVote={submittingVote}
              onSubmitVote={handleSubmitVote}
              onHoverChoice={setHoverChoice}
              onUrgencyChange={setVotingUrgent}
            />
          </motion.div>
        ) : gameState.phase === 'REVEAL' || gameState.phase === 'RESULTS' ? (
          <motion.div
            key={`results-${gameState.currentRound}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <RevealResultsScreen
              state={gameState}
              myPlayerId={session.playerId}
              onNextRound={handleNextRound}
              onEndGame={handleEndGame}
            />
          </motion.div>
        ) : gameState.phase === 'ENDED' ? (
          <motion.div
            key="ended"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <EndScreen
              state={gameState}
              myPlayerId={session.playerId}
              onRestart={handleRestartGame}
              onLeave={handleLeaveRoom}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Full-screen Countdown Overlay */}
      <AnimatePresence>
        {gameState?.phase === 'COUNTDOWN' && (
          <CountdownOverlay
            roundNumber={gameState.currentRound}
            endsAt={gameState.phaseEndsAt}
            serverOffsetMs={serverOffsetMs}
          />
        )}
      </AnimatePresence>

      <JoinCreateModal
        mode={modalMode}
        initialCode={initialJoinCode}
        loading={modalLoading}
        error={modalError}
        onClose={() => {
          setModalMode(null);
          setModalError(null);
        }}
        onCreate={handleCreateRoom}
        onJoin={handleJoinRoom}
      />

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
