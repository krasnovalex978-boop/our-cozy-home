import { createDefaultState } from './interactions.js';

const STORAGE_PREFIX = 'cozy_home_state_v1_';
const FIREBASE_DB_URL = 'https://moi-domik-default-rtdb.firebaseio.com';

export class SyncClient {
  constructor(roomCode, onStateUpdate) {
    this.roomCode = (roomCode || 'HOME2').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16) || 'HOME2';
    this.onStateUpdate = onStateUpdate;
    this.mode = 'local'; // 'firebase' | 'cloud' | 'local'
    this.pollTimer = null;
    this.es = null;
    this.bc = null;
    this.lastUpdatedAt = 0;
    this.currentState = null;

    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(`cozy_home_${this.roomCode}`);
      this.bc.onmessage = (ev) => {
        if (ev.data && ev.data.updatedAt > this.lastUpdatedAt) {
          this.lastUpdatedAt = ev.data.updatedAt;
          this.currentState = ev.data;
          this.onStateUpdate(ev.data, this.mode);
        }
      };
    }
  }

  _localKey() {
    return STORAGE_PREFIX + this.roomCode;
  }

  _roomUrl() {
    return `${FIREBASE_DB_URL}/rooms/${encodeURIComponent(this.roomCode)}.json`;
  }

  loadLocal() {
    try {
      const raw = localStorage.getItem(this._localKey());
      if (raw) return JSON.parse(raw);
    } catch {}
    return createDefaultState(this.roomCode);
  }

  saveLocal(state) {
    this.currentState = state;
    try {
      localStorage.setItem(this._localKey(), JSON.stringify(state));
    } catch {}
    if (this.bc) {
      try {
        this.bc.postMessage(state);
      } catch {}
    }
  }

  async init() {
    const localState = this.loadLocal();

    // 1. Primary: Firebase Realtime Database (instant online sync on GitHub Pages, iPhone & Android!)
    if (FIREBASE_DB_URL) {
      try {
        const res = await fetch(this._roomUrl(), { cache: 'no-store' });
        if (res.ok) {
          const remoteState = await res.json();
          this.mode = 'firebase';
          if (remoteState && typeof remoteState === 'object' && remoteState.characters) {
            this.lastUpdatedAt = remoteState.updatedAt || Date.now();
            this.saveLocal(remoteState);
            this._startFirebaseStream();
            this._startPolling(2500);
            return { state: remoteState, mode: 'cloud' };
          }
          // Seed initial apartment room in Firebase
          await fetch(this._roomUrl(), {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(localState),
          });
          this.lastUpdatedAt = localState.updatedAt || Date.now();
          this.saveLocal(localState);
          this._startFirebaseStream();
          this._startPolling(2500);
          return { state: localState, mode: 'cloud' };
        }
      } catch {
        // Fallback below if blocked/offline
      }
    }

    // 2. Fallback: local server.py / Netlify /api/state
    try {
      const res = await fetch(`/api/state?room=${encodeURIComponent(this.roomCode)}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        this.mode = 'cloud';
        if (data && data.state) {
          this.lastUpdatedAt = data.state.updatedAt || Date.now();
          this.saveLocal(data.state);
          this._startPolling(650);
          return { state: data.state, mode: 'cloud' };
        }
        await this.push(localState);
        this._startPolling(650);
        return { state: localState, mode: 'cloud' };
      }
    } catch {}

    this.mode = 'local';
    this.lastUpdatedAt = localState.updatedAt || Date.now();
    return { state: localState, mode: 'local' };
  }

  _buildFirebasePatch(state, patch) {
    const out = { updatedAt: state.updatedAt };
    if (!patch || typeof patch !== 'object') {
      return state;
    }
    if (patch.bothCharacters && typeof patch.bothCharacters === 'object') {
      if (patch.bothCharacters.him) out['characters/him'] = patch.bothCharacters.him;
      if (patch.bothCharacters.her) out['characters/her'] = patch.bothCharacters.her;
    } else if ((patch.actor === 'him' || patch.actor === 'her') && patch.character) {
      out[`characters/${patch.actor}`] = patch.character;
    }
    const keys = [
      'lighting',
      'floorLampOn',
      'bedLampOn',
      'plants',
      'notes',
      'feed',
      'tvPlaying',
      'tvMode',
      'tvReelIndex',
      'vinylPlaying',
      'sharedLinks',
      'candleLit',
      'mealType',
      'mealCustomName',
      'hasBouquet',
      'treeLightsOn',
      'gifts',
      'cat',
      'loveScore',
      'anniversaryDate',
      'lastCompliment',
      'lastEvent',
    ];
    for (const k of keys) {
      if (k in patch) out[k] = patch[k];
    }
    return out;
  }

  async push(state, patch = null) {
    state.updatedAt = Date.now();
    this.lastUpdatedAt = state.updatedAt;
    this.saveLocal(state);

    if (this.mode === 'firebase') {
      try {
        const body = patch ? this._buildFirebasePatch(state, patch) : state;
        await fetch(this._roomUrl(), {
          method: patch ? 'PATCH' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } catch {
        // Offline resilient
      }
      return;
    }

    if (this.mode !== 'cloud') return;
    try {
      const res = await fetch(`/api/state?room=${encodeURIComponent(this.roomCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: this.roomCode, state, patch }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.state && data.state.updatedAt > this.lastUpdatedAt) {
          this.lastUpdatedAt = data.state.updatedAt;
          this.saveLocal(data.state);
          this.onStateUpdate(data.state, 'cloud');
        }
      }
    } catch {}
  }

  _startFirebaseStream() {
    if (typeof EventSource === 'undefined') return;
    if (this.es) {
      this.es.close();
      this.es = null;
    }
    try {
      const es = new EventSource(this._roomUrl());
      const handleRemote = (ev) => {
        if (!ev?.data || ev.data === 'null') return;
        try {
          const msg = JSON.parse(ev.data);
          if (!msg || typeof msg !== 'object') return;
          const { path, data } = msg;
          if (data === null || data === undefined) return;
          if (path === '/' && data.characters) {
            if ((data.updatedAt || 0) > this.lastUpdatedAt) {
              this.lastUpdatedAt = data.updatedAt || Date.now();
              this.saveLocal(data);
              this.onStateUpdate(data, 'cloud');
            }
          } else if (path && path.startsWith('/') && this.currentState) {
            // Live incremental SSE update (instant character walk, gift, note, cat!)
            const next = JSON.parse(JSON.stringify(this.currentState));
            const parts = path.split('/').filter(Boolean);
            let cur = next;
            for (let i = 0; i < parts.length - 1; i++) {
              if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
              cur = cur[parts[i]];
            }
            cur[parts[parts.length - 1]] = data;
            if ((next.updatedAt || 0) >= this.lastUpdatedAt) {
              this.lastUpdatedAt = next.updatedAt || Date.now();
              this.saveLocal(next);
              this.onStateUpdate(next, 'cloud');
            }
          }
        } catch {}
      };
      es.addEventListener('put', handleRemote);
      es.addEventListener('patch', handleRemote);
      this.es = es;
    } catch {}
  }

  _startPolling(intervalMs = 1500) {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(async () => {
      if (document.hidden) return;
      try {
        if (this.mode === 'firebase') {
          const res = await fetch(this._roomUrl(), { cache: 'no-store' });
          if (!res.ok) return;
          const remote = await res.json();
          if (remote?.characters && (remote.updatedAt || 0) > this.lastUpdatedAt) {
            this.lastUpdatedAt = remote.updatedAt;
            this.saveLocal(remote);
            this.onStateUpdate(remote, 'cloud');
          }
          return;
        }
        const res = await fetch(`/api/state?room=${encodeURIComponent(this.roomCode)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.state && data.state.updatedAt > this.lastUpdatedAt) {
          this.lastUpdatedAt = data.state.updatedAt;
          this.saveLocal(data.state);
          this.onStateUpdate(data.state, 'cloud');
        }
      } catch {}
    }, intervalMs);
  }

  destroy() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (this.es) this.es.close();
    if (this.bc) this.bc.close();
  }
}
