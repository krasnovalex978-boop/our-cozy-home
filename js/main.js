import * as THREE from 'three';
import { ApartmentScene, FURNITURE_SPOTS, LIGHTING_MOODS, detectRoomAt } from './scene.js';
import { findSafeFloorSpot, isPointBlocked } from './characters.js';
import {
  ACCESSORIES,
  BOOKS_CATALOG,
  COMPLIMENTS,
  MEALS_CATALOG,
  PLANT_INFO,
  REACTIONS,
  REELS_CATALOG,
  computeCatHunger,
  computeHydration,
  createDefaultState,
  formatTimeAgo,
} from './interactions.js';
import { SyncClient } from './sync.js';
import { cozyAudio } from './audio.js';

const PROFILE_KEY = 'cozy_home_profile_v1';

const app = {
  role: 'him',
  roomCode: 'HOME2',
  state: createDefaultState('HOME2'),
  sync: null,
  syncMode: 'local',
  scene: null,
  deferredInstallPrompt: null,
  toastTimer: null,
  loveBannerTimer: null,
  lastShownComplimentAt: 0,
  lastShownEventId: null,
  notifyEnabled: localStorage.getItem('cozy_home_notify_v1') === '1',
  heartbeatTimer: null,
  activeSheet: null,
  loggedIn: false,
  lastPlayerRoom: null,
};

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  app.deferredInstallPrompt = e;
});

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function showLoveBanner(msg) {
  const el = $('love-banner');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(app.loveBannerTimer);
  app.loveBannerTimer = setTimeout(() => el.classList.add('hidden'), 5200);
}

function partnerRole() {
  return app.role === 'him' ? 'her' : 'him';
}

function boostLove(amount = 4) {
  app.state.loveScore = Math.min(100, (app.state.loveScore || 30) + amount);
}

function addFeed(text) {
  const now = Date.now();
  const id = `f_${now}_${Math.random().toString(36).slice(2, 6)}`;
  app.state.feed = app.state.feed || [];
  app.state.feed.unshift({ id, text, at: now });
  app.state.feed = app.state.feed.slice(0, 30);
  // Broadcast live activity event so partner gets an instant notification!
  app.state.lastEvent = {
    id,
    actor: app.role,
    text,
    at: now,
  };
  app.lastShownEventId = id;
}

async function sendSystemNotification(title, body) {
  if (!app.notifyEnabled) return;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          tag: 'cozy-home-activity',
          renotify: true,
        });
        return;
      }
    }
    new Notification(title, { body, icon: './icons/icon-192.png' });
  } catch {}
}

function handlePartnerEvent(ev) {
  if (!ev || !ev.id || ev.id === app.lastShownEventId) return;
  if (ev.actor === app.role) {
    app.lastShownEventId = ev.id;
    return;
  }
  // Only notify for fresh live actions (within last 30 sec)
  if (!ev.at || Date.now() - ev.at > 30000) {
    app.lastShownEventId = ev.id;
    return;
  }
  app.lastShownEventId = ev.id;
  const senderName = app.state.characters[ev.actor]?.name || (ev.actor === 'him' ? 'Он' : 'Она');
  showLoveBanner(`🔔 ${ev.text}`);
  if (!document.hidden) {
    cozyAudio.playPop(680);
  }
  sendSystemNotification(`Наш Домик 3D • ${senderName}`, ev.text);
}

function refreshNotifyButton() {
  const btn = $('btn-notify');
  if (!btn) return;
  const supported = typeof Notification !== 'undefined';
  const granted = supported && Notification.permission === 'granted' && app.notifyEnabled;
  btn.textContent = app.notifyEnabled ? (granted ? '🔔' : '🔔') : '🔕';
  btn.classList.toggle('active', app.notifyEnabled);
}

async function toggleNotifications() {
  if (!app.notifyEnabled) {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {}
    }
    app.notifyEnabled = true;
    localStorage.setItem('cozy_home_notify_v1', '1');
    refreshNotifyButton();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      showToast('🔔 Уведомления включены!');
      sendSystemNotification('Наш Домик 3D', 'Теперь ты будешь видеть, что делает половинка! 💚🩷');
    } else {
      showToast('🔔 Уведомления внутри приложения включены!');
    }
  } else {
    app.notifyEnabled = false;
    localStorage.setItem('cozy_home_notify_v1', '0');
    refreshNotifyButton();
    showToast('🔕 Системные уведомления выключены');
  }
}

function saveAndSync(patch = {}, moveBoth = false) {
  const me = app.state.characters[app.role];
  me.lastSeen = Date.now();
  const fullPatch = moveBoth
    ? {
        bothCharacters: {
          him: { ...app.state.characters.him },
          her: { ...app.state.characters.her },
        },
        loveScore: app.state.loveScore,
        ...(app.state.lastEvent ? { lastEvent: app.state.lastEvent } : {}),
        ...patch,
      }
    : {
        actor: app.role,
        character: { ...me },
        loveScore: app.state.loveScore,
        ...(app.state.lastEvent ? { lastEvent: app.state.lastEvent } : {}),
        ...patch,
      };
  app.sync?.push(app.state, fullPatch);
  refreshHUD();
}

function ensureRoomDefaults(st) {
  const def = createDefaultState(st.roomCode || app.roomCode);
  st.plants = { ...def.plants, ...(st.plants || {}) };
  if (st.loveScore === undefined) st.loveScore = def.loveScore;
  if (st.candleLit === undefined) st.candleLit = def.candleLit;
  if (st.floorLampOn === undefined) st.floorLampOn = true;
  if (st.bedLampOn === undefined) st.bedLampOn = true;
  if (st.mealType === undefined) st.mealType = def.mealType;
  if (st.mealCustomName === undefined) st.mealCustomName = '';
  if (st.hasBouquet === undefined) st.hasBouquet = def.hasBouquet;
  if (st.treeLightsOn === undefined) st.treeLightsOn = true;
  if (!Array.isArray(st.gifts)) st.gifts = def.gifts;
  if (!st.cat) st.cat = def.cat;
  if (!st.tvMode) st.tvMode = 'reels';
  return st;
}

function getActiveMealLabel() {
  if (app.state.mealType === 'custom' && app.state.mealCustomName) {
    return app.state.mealCustomName;
  }
  const found = MEALS_CATALOG.find((m) => m.id === app.state.mealType);
  return found ? found.name : '';
}

// --- Apply State to 3D Scene & UI ---
function applyStateToScene(rawState) {
  const state = ensureRoomDefaults(rawState);
  app.state = state;
  if (!app.scene) return;

  app.scene.setLightingMood(state.lighting || 'sunset');
  app.scene.setLamps(state.floorLampOn !== false, state.bedLampOn !== false);
  app.scene.tvPlaying = !!state.tvPlaying;
  app.scene.tvMode = state.tvMode || 'reels';
  app.scene.tvReelIndex = state.tvReelIndex || 0;
  app.scene.vinylPlaying = !!state.vinylPlaying;
  app.scene.hasBouquet = !!state.hasBouquet;
  app.scene.treeLightsOn = state.treeLightsOn !== false;
  app.scene.updateTreeGifts(state.gifts || []);
  app.scene.updateDiningVisuals(state.mealType || 'none', !!state.candleLit);
  app.scene.updateFridgeNotesVisual(state.notes || []);

  ['him', 'her'].forEach((r) => {
    const data = state.characters?.[r];
    const ch = app.scene.characters[r];
    if (!data || !ch) return;
    ch.moveTo(data.x, data.z, data.activity || 'idle', data.rot ?? null, !!data.holdingPhone);
    if (data.accessory && ch.accessory !== data.accessory) {
      ch.setAccessory(data.accessory);
    }
  });

  if (state.cat && app.scene.cat) {
    let cx = state.cat.x;
    let cz = state.cat.z;
    const act = state.cat.activity || 'idle';
    if (act !== 'bed' && act !== 'catbed' && act !== 'eating' && isPointBlocked(cx, cz, 0.12)) {
      const safe = findSafeFloorSpot(cx, cz);
      cx = safe.x;
      cz = safe.z;
    }
    app.scene.cat.moveTo(cx, cz, act, state.cat.rot ?? null);
    if (act === 'purr') app.scene.cat.triggerPurr();
    if (app.scene.catKibble) {
      app.scene.catKibble.visible = computeCatHunger(state.cat) > 25;
    }
  }

  // Pop romantic compliment notification if partner just sent one!
  const comp = state.lastCompliment;
  if (comp && comp.at > app.lastShownComplimentAt && Date.now() - comp.at < 15000) {
    app.lastShownComplimentAt = comp.at;
    const senderName = state.characters[comp.from]?.name || (comp.from === 'him' ? 'Он' : 'Она');
    showLoveBanner(`💌 ${senderName}: ${comp.text}`);
    if (comp.from !== app.role) {
      cozyAudio.playRomance();
      sendSystemNotification(`💌 ${senderName}`, comp.text);
    }
  }

  // Live notification banner & OS notification for any partner activity!
  if (state.lastEvent && app.loggedIn) {
    handlePartnerEvent(state.lastEvent);
  }

  refreshHUD();
  // Never wipe/rebuild an open sheet while the user is typing in an input (especially on iPhone!)
  const activeEl = document.activeElement;
  const sheetBody = $('sheet-body');
  const isTypingInSheet = Boolean(
    activeEl &&
    sheetBody &&
    sheetBody.contains(activeEl) &&
    (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')
  );
  if (app.activeSheet === 'plants') renderPlantsSheet();
  if (app.activeSheet === 'fridge') renderFridgeSheet(true);
  if (app.activeSheet === 'reels' && !isTypingInSheet) renderReelsSheet();
  if (app.activeSheet === 'romance' && !isTypingInSheet) renderRomanceSheet();
  if (app.activeSheet === 'kitchen' && !isTypingInSheet) renderKitchenSheet();
  if (app.activeSheet === 'cat' && !isTypingInSheet) renderCatSheet();
  if (app.activeSheet === 'tree' && !isTypingInSheet) renderTreeSheet();
  if (app.activeSheet === 'home' && !isTypingInSheet) openHomeHubSheet();
}

function refreshHUD() {
  const me = app.state.characters[app.role];
  const partner = app.state.characters[partnerRole()];

  $('hud-my-name').textContent = me?.name || (app.role === 'him' ? 'Он' : 'Она');
  $('hud-room-badge').textContent = `${app.roomCode} • ${app.syncMode === 'cloud' ? '☁️ Онлайн' : '📱 Локально'}`;
  $('hud-my-dot').className = `avatar-dot ${app.role === 'her' ? 'pink' : ''}`;

  const partnerOnline = partner?.lastSeen && Date.now() - partner.lastSeen < 40000;
  $('partner-online-dot').className = `dot ${partnerOnline ? 'online' : ''}`;
  $('partner-status-text').textContent = `${partner?.name || (partnerRole() === 'him' ? 'Он' : 'Она')}: ${
    partnerOnline ? 'сейчас здесь 💚' : formatTimeAgo(partner?.lastSeen)
  }`;

  const moodIcons = { morning: '☀️', day: '🌤️', sunset: '🌇', night: '🌙', romantic: '🕯️' };
  $('btn-light').textContent = moodIcons[app.state.lighting] || '🌇';
  $('btn-music').classList.toggle('active', !!app.state.vinylPlaying);
  $('btn-phone-fab')?.classList.toggle('active', !!me?.holdingPhone);

  ['him', 'her'].forEach((r) => {
    const c = app.state.characters[r];
    const isOnline = r === app.role || (c?.lastSeen && Date.now() - c.lastSeen < 40000);
    $(`name-tag-${r}`).textContent = c?.name || (r === 'him' ? 'Он' : 'Она');
    $(`dot-${r}`).className = `dot ${isOnline ? 'online' : ''}`;

    const bubbleEl = $(`bubble-${r}`);
    const freshBubble = c?.bubble && Date.now() - (c.bubbleAt || 0) < 7000;
    if (freshBubble) {
      bubbleEl.textContent = c.bubble;
      bubbleEl.classList.remove('hidden');
    } else {
      bubbleEl.classList.add('hidden');
    }
  });

  if (app.state.cat) {
    $('name-tag-cat').textContent = app.state.cat.name || 'Мурка';
    const cb = $('bubble-cat');
    const freshCat = app.state.cat.bubble && Date.now() - (app.state.cat.bubbleAt || 0) < 6000;
    if (freshCat) {
      cb.textContent = app.state.cat.bubble;
      cb.classList.remove('hidden');
    } else {
      cb.classList.add('hidden');
    }
  }

  // Highlight unopened gifts left by partner under the Christmas tree!
  const unreadGifts = (app.state.gifts || []).filter((g) => !g.opened && g.from !== app.role);
  const alertPill = $('gift-alert-pill');
  const treeBadgeWrap = $('label-tree-gift');
  const treeBadgeBtn = $('btn-tree-gift-badge');
  if (unreadGifts.length > 0) {
    const latest = unreadGifts[0];
    const sender = app.state.characters[latest.from]?.name || (latest.from === 'him' ? 'Он' : 'Она');
    alertPill.textContent = `🎁 ${sender} оставил(а) подарок под ёлкой! ✨`;
    alertPill.classList.remove('hidden');
    treeBadgeBtn.textContent = `🎁 От: ${sender}!`;
    treeBadgeWrap.classList.remove('hidden');
  } else {
    alertPill.classList.add('hidden');
    treeBadgeWrap.classList.add('hidden');
  }
}

function updateFloatingLabels(elapsed) {
  if (!app.scene) return;
  // Keep top room pill highlighted in sync with whichever room your character is in
  if (app.loggedIn) {
    const myChar = app.scene.characters[app.role];
    if (myChar) {
      const currentRoom = detectRoomAt(myChar.position.x, myChar.position.z);
      if (currentRoom !== app.lastPlayerRoom) {
        app.lastPlayerRoom = currentRoom;
        if (!app.scene.followPaused && !app.scene.topDownMode) {
          document.querySelectorAll('.room-chip').forEach((c) => {
            c.classList.toggle('active', c.dataset.room === currentRoom);
          });
        }
      }
    }
  }

  const computedPlants = {};
  Object.keys(PLANT_INFO).forEach((pid) => {
    computedPlants[pid] = { water: computeHydration(app.state.plants?.[pid]) };
  });
  app.scene.updatePlantsVisuals(computedPlants, elapsed);

  ['him', 'her'].forEach((r) => {
    const ch = app.scene.characters[r];
    const el = $(`label-${r}`);
    if (!ch || !el) return;
    const headPos = new THREE.Vector3(
      ch.position.x,
      ch.activity === 'bed' || ch.activity === 'bed_cuddle' ? 1.25 : 1.2,
      ch.position.z
    );
    const p = app.scene.projectToScreen(headPos);
    if (p.visible) {
      el.style.opacity = '1';
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
    } else {
      el.style.opacity = '0';
    }
  });

  if (app.scene.cat) {
    const catEl = $('label-cat');
    const cp = app.scene.projectToScreen(
      new THREE.Vector3(
        app.scene.cat.position.x,
        app.scene.cat.activity === 'bed' ? 1.32 : 0.85,
        app.scene.cat.position.z
      )
    );
    if (cp.visible) {
      catEl.style.opacity = '1';
      catEl.style.left = `${cp.x}px`;
      catEl.style.top = `${cp.y}px`;
    } else {
      catEl.style.opacity = '0';
    }
  }

  // Project glowing gift badge above the Christmas tree when partner left a gift
  const treeBadge = $('label-tree-gift');
  if (treeBadge && !treeBadge.classList.contains('hidden')) {
    const tp = app.scene.projectToScreen(new THREE.Vector3(2.42, 2.65, -4.15));
    if (tp.visible) {
      treeBadge.style.opacity = '1';
      treeBadge.style.left = `${tp.x}px`;
      treeBadge.style.top = `${tp.y}px`;
    } else {
      treeBadge.style.opacity = '0';
    }
  }
}

function selectRoomChip(roomKey) {
  document.querySelectorAll('.room-chip').forEach((c) => {
    c.classList.toggle('active', c.dataset.room === roomKey);
  });
  app.scene?.focusCamera(roomKey);
}

// --- Core & Romantic Actions ---
function walkToFloor(point) {
  const x = Math.max(-6.5, Math.min(6.5, point.x));
  const z = Math.max(-4.7, Math.min(4.7, point.z));
  const me = app.state.characters[app.role];
  me.x = Number(x.toFixed(2));
  me.z = Number(z.toFixed(2));
  me.activity = 'idle';
  app.scene.followPaused = false;
  app.scene._cameraGoal = null;
  app.scene._targetGoal = null;
  app.scene.characters[app.role].moveTo(me.x, me.z, 'idle');
  app.scene.showWalkRipple(me.x, me.z, app.role === 'him' ? '#4ade80' : '#f472b6');
  cozyAudio.playPop(460);
  saveAndSync();
}

// 1. Romantic Cuddle Watching on Sofa!
function startCuddleCinema(openReelsAfter = false) {
  const himSpot = FURNITURE_SPOTS.sofa_cuddle.him;
  const herSpot = FURNITURE_SPOTS.sofa_cuddle.her;
  const now = Date.now();

  Object.assign(app.state.characters.him, {
    x: himSpot.x, z: himSpot.z, rot: himSpot.rot, activity: 'sofa_cuddle',
    bubble: 'Смотрим в обнимку 💑🎬', bubbleAt: now,
  });
  Object.assign(app.state.characters.her, {
    x: herSpot.x, z: herSpot.z, rot: herSpot.rot, activity: 'sofa_cuddle',
    bubble: 'Так уютно рядом 🩷✨', bubbleAt: now,
  });

  app.state.tvPlaying = true;
  app.state.tvMode = 'cinema';
  app.state.lighting = 'romantic';
  boostLove(8);

  app.scene.characters.him.moveTo(himSpot.x, himSpot.z, 'sofa_cuddle', himSpot.rot);
  app.scene.characters.her.moveTo(herSpot.x, herSpot.z, 'sofa_cuddle', herSpot.rot);
  app.scene.tvPlaying = true;
  app.scene.tvMode = 'cinema';
  app.scene.setLightingMood('romantic');
  app.scene.spawnParticles('heart', 0.5, 1.0, -2.15, 16);
  selectRoomChip('living');

  cozyAudio.playRomance();
  showToast('Устроились на диване смотреть кино в обнимку 💑🎬');
  addFeed(`${app.state.characters[app.role].name} позвал(а) смотреть кино в обнимку 💑🎬`);
  saveAndSync({ tvPlaying: true, tvMode: 'cinema', lighting: 'romantic', feed: app.state.feed }, true);

  if (openReelsAfter) openReelsSheet();
  else closeSheet();
}

// 2. Candlelight Romantic Dinner Together!
function startCandlelightDinner(mealId = null) {
  const himSpot = FURNITURE_SPOTS.dining.him;
  const herSpot = FURNITURE_SPOTS.dining.her;
  const now = Date.now();
  const meal = mealId || app.state.mealType || 'pasta';
  const mealObj = MEALS_CATALOG.find((m) => m.id === meal) || MEALS_CATALOG[0];

  Object.assign(app.state.characters.him, {
    x: himSpot.x, z: himSpot.z, rot: himSpot.rot, activity: 'dining',
    bubble: `Ужин при свечах 🕯️${mealObj.emoji}`, bubbleAt: now,
  });
  Object.assign(app.state.characters.her, {
    x: herSpot.x, z: herSpot.z, rot: herSpot.rot, activity: 'dining',
    bubble: 'Очень вкусно! 💚🩷', bubbleAt: now,
  });

  app.state.candleLit = true;
  app.state.mealType = mealObj.id;
  app.state.lighting = 'romantic';
  boostLove(8);

  app.scene.characters.him.moveTo(himSpot.x, himSpot.z, 'dining', himSpot.rot);
  app.scene.characters.her.moveTo(herSpot.x, herSpot.z, 'dining', herSpot.rot);
  app.scene.updateDiningVisuals(mealObj.id, true);
  app.scene.setLightingMood('romantic');
  app.scene.spawnParticles('heart', -2.35, 1.35, 2.85, 14);
  selectRoomChip('kitchen');

  cozyAudio.playRomance();
  showToast(`Романтический ужин при свечах: ${mealObj.emoji} ${mealObj.name}!`);
  addFeed(`Романтический ужин при свечах (${mealObj.name}) 🕯️${mealObj.emoji}`);
  saveAndSync({
    candleLit: true,
    mealType: mealObj.id,
    lighting: 'romantic',
    feed: app.state.feed,
  }, true);
  closeSheet();
}

// 3. Slow Dance Together under Vinyl!
function startSlowDance() {
  const himSpot = FURNITURE_SPOTS.dance.him;
  const herSpot = FURNITURE_SPOTS.dance.her;
  const now = Date.now();

  Object.assign(app.state.characters.him, {
    x: himSpot.x, z: himSpot.z, rot: himSpot.rot, activity: 'dance',
    bubble: 'Танцуем вместе 💃🎵', bubbleAt: now,
  });
  Object.assign(app.state.characters.her, {
    x: herSpot.x, z: herSpot.z, rot: herSpot.rot, activity: 'dance',
    bubble: 'Медленный танец 🩷✨', bubbleAt: now,
  });

  app.state.vinylPlaying = true;
  app.state.lighting = 'romantic';
  boostLove(9);

  app.scene.characters.him.moveTo(himSpot.x, himSpot.z, 'dance', himSpot.rot);
  app.scene.characters.her.moveTo(herSpot.x, herSpot.z, 'dance', herSpot.rot);
  app.scene.vinylPlaying = true;
  app.scene.setLightingMood('romantic');
  cozyAudio.setMusic(true);
  cozyAudio.playRomance();
  app.scene.spawnParticles('heart', 0.5, 1.1, -0.45, 16);
  selectRoomChip('living');

  showToast('Медленный танец под винил в гостиной 💃🎵');
  addFeed(`${app.state.characters[app.role].name} пригласил(а) на медленный танец 💃🎵`);
  saveAndSync({ vinylPlaying: true, lighting: 'romantic', feed: app.state.feed }, true);
  closeSheet();
}

// 4. Cuddle Sleep on Bed!
function startCuddleBed() {
  const himSpot = FURNITURE_SPOTS.bed_cuddle.him;
  const herSpot = FURNITURE_SPOTS.bed_cuddle.her;
  const now = Date.now();

  Object.assign(app.state.characters.him, {
    x: himSpot.x, z: himSpot.z, rot: himSpot.rot, activity: 'bed_cuddle',
    bubble: 'Сладких снов в обнимку 🌙💚', bubbleAt: now,
  });
  Object.assign(app.state.characters.her, {
    x: herSpot.x, z: herSpot.z, rot: herSpot.rot, activity: 'bed_cuddle',
    bubble: 'Спокойной ночи 🩷✨', bubbleAt: now,
  });

  app.state.lighting = 'night';
  boostLove(7);

  app.scene.characters.him.moveTo(himSpot.x, himSpot.z, 'bed_cuddle', himSpot.rot);
  app.scene.characters.her.moveTo(herSpot.x, herSpot.z, 'bed_cuddle', herSpot.rot);
  app.scene.setLightingMood('night');
  app.scene.spawnParticles('heart', -5.1, 1.1, -3.4, 14);
  selectRoomChip('bedroom');

  cozyAudio.playRomance();
  showToast('Устроились спать в обнимку 🌙💚🩷');
  addFeed(`Уснули в обнимку под гирляндой 🌙💚🩷`);
  saveAndSync({ lighting: 'night', feed: app.state.feed }, true);
  closeSheet();
}

// 5. Gather by Christmas Tree!
function celebrateAtTree() {
  const himSpot = FURNITURE_SPOTS.tree.him;
  const herSpot = FURNITURE_SPOTS.tree.her;
  const now = Date.now();
  Object.assign(app.state.characters.him, {
    x: himSpot.x, z: himSpot.z, rot: himSpot.rot, activity: 'hug',
    bubble: 'С праздником! 🎄✨', bubbleAt: now,
  });
  Object.assign(app.state.characters.her, {
    x: herSpot.x, z: herSpot.z, rot: herSpot.rot, activity: 'hug',
    bubble: 'Волшебная ёлка! 🎄🩷', bubbleAt: now,
  });
  app.state.treeLightsOn = true;
  app.scene.treeLightsOn = true;
  boostLove(7);
  app.scene.characters.him.moveTo(himSpot.x, himSpot.z, 'hug', himSpot.rot);
  app.scene.characters.her.moveTo(herSpot.x, herSpot.z, 'hug', herSpot.rot);
  app.scene.characters.him.triggerWave();
  app.scene.characters.her.triggerWave();
  app.scene.spawnParticles('heart', 2.42, 1.35, -3.7, 16);
  app.scene.spawnParticles('note', 2.42, 1.8, -4.15, 8);
  selectRoomChip('living');
  cozyAudio.playRomance();
  showToast('🎄 У ёлочки вместе!');
  addFeed(`Встретились у новогодней ёлки 🎄✨`);
  saveAndSync({ treeLightsOn: true, feed: app.state.feed }, true);
  closeSheet();
}

// 6. Gift Virtual Bouquet!
function giftBouquet() {
  app.state.hasBouquet = true;
  app.scene.hasBouquet = true;
  boostLove(6);
  app.scene.spawnParticles('heart', 0.78, 0.8, -3.45, 16);
  cozyAudio.playRomance();
  const me = app.state.characters[app.role];
  me.bubble = 'Свежий букет для нас! 💐';
  me.bubbleAt = Date.now();
  selectRoomChip('living');
  showToast('💐 На столике в гостиной появился свежий букет!');
  addFeed(`${me.name} поставил(а) свежий букет на столик 💐`);
  saveAndSync({ hasBouquet: true, feed: app.state.feed });
  closeSheet();
}

// 6. Send Romantic Compliment
function sendCompliment(customText = null) {
  const text = (customText && customText.trim()) || COMPLIMENTS[Math.floor(Math.random() * COMPLIMENTS.length)];
  const now = Date.now();
  const me = app.state.characters[app.role];
  app.state.lastCompliment = { from: app.role, text, at: now };
  app.lastShownComplimentAt = now;
  me.bubble = '💌 Отправил(а) нежность';
  me.bubbleAt = now;
  boostLove(5);
  app.scene.spawnParticles('heart', me.x, 1.0, me.z, 14);
  cozyAudio.playRomance();
  showLoveBanner(`💌 ${me.name}: ${text}`);
  addFeed(`${me.name} отправил(а) комплимент: «${text}»`);
  saveAndSync({ lastCompliment: app.state.lastCompliment, feed: app.state.feed });
}

// --- Personal Smartphone Anywhere 📱 ---
function togglePhone(forceState = null, openReels = false) {
  const me = app.state.characters[app.role];
  const next = forceState !== null ? !!forceState : !me.holdingPhone;
  me.holdingPhone = next;
  const now = Date.now();
  if (next) {
    me.bubble = me.activity === 'bed' || me.activity === 'bed_cuddle'
      ? 'Смотрю рилсы в кровати 📱'
      : 'Смотрю рилсы 📱';
    me.bubbleAt = now;
    showToast('📱 Достали телефон — смотрим рилсы');
    addFeed(`${me.name} смотрит рилсы с телефона 📱`);
  } else {
    me.bubble = me.activity === 'bed' || me.activity === 'bed_cuddle' ? 'Спать 😴' : 'Убрал(а) телефон';
    me.bubbleAt = now;
    showToast('📱 Телефон убран');
  }
  app.scene.characters[app.role].holdingPhone = next;
  cozyAudio.playPop(next ? 580 : 420);
  saveAndSync({ feed: app.state.feed });
  if (openReels) openReelsSheet();
}

// --- Lamp Switches 💡 ---
function toggleFloorLamp() {
  app.state.floorLampOn = !(app.state.floorLampOn !== false);
  app.scene.setLamps(app.state.floorLampOn, app.state.bedLampOn !== false);
  cozyAudio.playLamp();
  showToast(app.state.floorLampOn ? '💡 Торшер включён' : '🌑 Торшер выключен');
  saveAndSync({ floorLampOn: app.state.floorLampOn });
  if (app.activeSheet === 'home') openHomeHubSheet();
}

function toggleBedLamp() {
  app.state.bedLampOn = !(app.state.bedLampOn !== false);
  app.scene.setLamps(app.state.floorLampOn !== false, app.state.bedLampOn);
  cozyAudio.playLamp();
  showToast(app.state.bedLampOn ? '🛏️ Ночник включён' : '🌙 Ночник выключен');
  saveAndSync({ bedLampOn: app.state.bedLampOn });
  if (app.activeSheet === 'home') openHomeHubSheet();
}

// --- Christmas Tree Gifts 🎁 ---
function normalizeGiftUrl(raw) {
  const s = (raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return `https://${s}`;
  return '';
}

function placeGiftUnderTree(text, rawUrl = '') {
  let clean = (text || '').trim();
  let url = normalizeGiftUrl(rawUrl);
  // If user pasted a link straight into the main text box, extract it nicely too
  if (!url && /^https?:\/\//i.test(clean)) {
    url = clean;
    clean = 'Сюрприз по ссылке 🌐✨';
  }
  if (!clean && url) clean = 'Сюрприз-сайт 🌐✨';
  if (!clean) return;

  const me = app.state.characters[app.role];
  const now = Date.now();
  const gift = {
    id: `g_${now}`,
    from: app.role,
    text: clean,
    url,
    opened: false,
    at: now,
  };
  app.state.gifts = app.state.gifts || [];
  app.state.gifts.unshift(gift);
  app.state.gifts = app.state.gifts.slice(0, 12);
  app.scene.updateTreeGifts(app.state.gifts);

  const spot = FURNITURE_SPOTS.tree[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'idle';
  me.bubble = 'Положил(а) подарок под ёлку! 🎁';
  me.bubbleAt = now;
  boostLove(6);

  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'idle', spot.rot);
  app.scene.characters[app.role].triggerWave();
  app.scene.spawnParticles('heart', 2.42, 0.9, -3.75, 14);
  selectRoomChip('living');
  cozyAudio.playRomance();
  showToast('🎁 Подарок положен под ёлку!');
  addFeed(`${me.name} положил(а) подарок под ёлку 🎁🎄`);
  saveAndSync({ gifts: app.state.gifts, feed: app.state.feed });
  renderTreeSheet();
}

function openGiftFromTree(giftId) {
  const g = (app.state.gifts || []).find((x) => x.id === giftId);
  if (!g) return;
  g.opened = true;
  const me = app.state.characters[app.role];
  const fromName = app.state.characters[g.from]?.name || (g.from === 'him' ? 'Он' : 'Она');
  me.bubble = `Открыл(а) подарок! 🎁✨`;
  me.bubbleAt = Date.now();
  boostLove(5);

  app.scene.updateTreeGifts(app.state.gifts);
  app.scene.spawnParticles('heart', 2.42, 1.2, -3.85, 18);
  app.scene.spawnParticles('note', 2.42, 1.5, -4.15, 8);
  cozyAudio.playRomance();
  showLoveBanner(`🎁 Подарок от ${fromName}: ${g.text}`);
  addFeed(`${me.name} открыл(а) подарок под ёлкой: «${g.text}» 🎁✨`);
  saveAndSync({ gifts: app.state.gifts, feed: app.state.feed });
  renderTreeSheet();
}

function renderTreeSheet() {
  const body = $('sheet-body');
  const gifts = app.state.gifts || [];
  body.innerHTML = `
    <div class="action-grid">
      <button class="action-tile pink-glow" id="t-gather">
        <span class="t-ico">🎄</span>
        <strong>Вдвоём к ёлке</strong>
      </button>
      <button class="action-tile" id="t-garland">
        <span class="t-ico">✨</span>
        <strong>${app.state.treeLightsOn !== false ? 'Гирлянда вкл' : 'Гирлянда выкл'}</strong>
      </button>
    </div>
    <form id="gift-form" style="display:flex;flex-direction:column;gap:7px;">
      <input type="text" id="gift-input" maxlength="90" placeholder="Название подарка (напр. мой сайт для тебя ❤️)" style="padding:10px 12px;border-radius:14px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.08);color:#fff;font-size:14px;outline:none;" />
      <div class="note-form">
        <input type="text" id="gift-url-input" placeholder="🔗 Ссылка на сайт/подарок (необязательно)" />
        <button type="submit" class="romance-btn" style="width:auto;padding:10px 14px;white-space:nowrap;">🎁 Положить</button>
      </div>
    </form>
    <div id="gifts-list" style="display:flex;flex-direction:column;gap:8px;"></div>
  `;

  body.querySelector('#t-gather').onclick = celebrateAtTree;
  body.querySelector('#t-garland').onclick = () => {
    app.state.treeLightsOn = !(app.state.treeLightsOn !== false);
    app.scene.treeLightsOn = app.state.treeLightsOn;
    cozyAudio.playLamp();
    saveAndSync({ treeLightsOn: app.state.treeLightsOn });
    renderTreeSheet();
  };
  body.querySelector('#gift-form').onsubmit = (e) => {
    e.preventDefault();
    const inp = body.querySelector('#gift-input');
    const urlInp = body.querySelector('#gift-url-input');
    placeGiftUnderTree(inp.value, urlInp.value);
    inp.value = '';
    urlInp.value = '';
  };

  const list = body.querySelector('#gifts-list');
  gifts.forEach((g) => {
    const el = document.createElement('div');
    el.className = 'note-item';
    if (!g.opened && g.from !== app.role) {
      el.style.borderColor = 'rgba(255, 209, 102, 0.85)';
      el.style.background = 'rgba(255, 209, 102, 0.14)';
    }
    const who = app.state.characters[g.from]?.name || (g.from === 'him' ? 'Он' : 'Она');
    const canSee = g.opened || g.from === app.role;
    const safeUrl = g.url && /^https?:\/\//i.test(g.url) ? g.url : '';
    el.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div class="note-author ${g.from}">🎁 От: ${who} ${!g.opened && g.from !== app.role ? '• НОВЫЙ ✨' : ''}</div>
        <div style="font-size:13.5px;">${canSee ? g.text.replace(/</g, '&lt;') : 'Сюрприз упакован 🎀'}</div>
        ${
          canSee && safeUrl
            ? `<a href="${safeUrl.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:6px 11px;border-radius:10px;background:rgba(147,197,253,0.2);color:#93c5fd;font-size:12.5px;font-weight:700;text-decoration:none;">🔗 Открыть подарок ↗</a>`
            : ''
        }
      </div>
      ${
        !g.opened
          ? `<button class="romance-btn" style="width:auto;padding:7px 12px;font-size:12px;">Открыть 🎁</button>`
          : `<button class="close-btn" style="width:26px;height:26px;font-size:12px;">✕</button>`
      }
    `;
    el.querySelector('button').onclick = () => {
      if (!g.opened) {
        openGiftFromTree(g.id);
      } else {
        app.state.gifts = app.state.gifts.filter((x) => x.id !== g.id);
        app.scene.updateTreeGifts(app.state.gifts);
        saveAndSync({ gifts: app.state.gifts });
        renderTreeSheet();
      }
    };
    list.appendChild(el);
  });
}

function openTreeSheet() {
  openSheet('🎄 Ёлка и подарки', 'tree');
  renderTreeSheet();
}

// --- Regular Apartment Actions ---
function goLieOnBed() {
  const spot = FURNITURE_SPOTS.bed[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'bed';
  me.bubble = 'Отдыхаю 😴';
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'bed', spot.rot);
  cozyAudio.playPop(380);
  selectRoomChip('bedroom');

  const partner = app.state.characters[partnerRole()];
  if (partner?.activity === 'bed' || partner?.activity === 'bed_cuddle') {
    app.scene.spawnParticles('heart', -5.1, 1.0, -3.4, 10);
    showToast('Вы отдыхаете вместе на кровати 💚🩷');
    addFeed(`${me.name} лёг(ла) рядом отдыхать 💚🩷`);
  } else {
    showToast('Уютно устроились на кровати 🛏️');
    addFeed(`${me.name} отдыхает на кровати 🛏️`);
  }
  saveAndSync({ feed: app.state.feed });
}

function goWatchReels(openSheet = true) {
  const spot = FURNITURE_SPOTS.sofa[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'sofa';
  me.bubble = 'Смотрю рилсы 🎬';
  me.bubbleAt = Date.now();
  app.state.tvPlaying = true;
  app.state.tvMode = 'reels';
  app.scene.tvPlaying = true;
  app.scene.tvMode = 'reels';
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'sofa', spot.rot);
  cozyAudio.playPop(560);
  addFeed(`${me.name} смотрит рилсы на диване 🎬`);
  saveAndSync({ tvPlaying: true, tvMode: 'reels', feed: app.state.feed });
  if (openSheet) openReelsSheet();
}

function waterPlant(plantId) {
  const spot = FURNITURE_SPOTS[plantId];
  const info = PLANT_INFO[plantId];
  if (!spot || !info) return;

  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.activity = 'watering';
  me.bubble = `Поливаю ${info.emoji}💧`;
  me.bubbleAt = Date.now();

  app.state.plants[plantId] = { water: 100, lastWatered: Date.now() };
  boostLove(3);
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'watering');
  app.scene.characters[app.role].triggerWatering();

  const meshPos = app.scene.plantsMeshes[plantId]?.group.position;
  if (meshPos) app.scene.spawnParticles('water', meshPos.x, (meshPos.y || 0) + 0.85, meshPos.z, 14);
  cozyAudio.playWater();
  showToast(`${info.emoji} ${info.name} полит(а)! Влажность 100% 💧`);
  addFeed(`${me.name} полил(а) ${info.name} ${info.emoji}💧`);
  saveAndSync({ plants: app.state.plants, feed: app.state.feed });
  if (app.activeSheet === 'plants') renderPlantsSheet();
}

function cookMeal(mealId, customName = '') {
  const isCustom = mealId === 'custom' && customName.trim();
  const meal = MEALS_CATALOG.find((m) => m.id === mealId) || MEALS_CATALOG[0];
  const label = isCustom ? customName.trim() : meal.name;
  const emoji = isCustom ? '🍳' : meal.emoji;

  const spot = FURNITURE_SPOTS.stove[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'cook';
  me.holdingPhone = false;
  me.bubble = `Готовлю ${label} ${emoji}`;
  me.bubbleAt = Date.now();
  app.state.mealType = isCustom ? 'custom' : meal.id;
  app.state.mealCustomName = isCustom ? label : '';
  boostLove(4);

  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'cook', spot.rot, false);
  app.scene.updateDiningVisuals(app.state.mealType, app.state.candleLit);
  app.scene.spawnParticles('steam', -6.3, 1.25, 2.45, 10);
  cozyAudio.playPop(540);
  selectRoomChip('kitchen');
  showToast(`🍳 На столе: ${label}`);
  addFeed(`${me.name} готовит ${label} ${emoji}`);
  saveAndSync({ mealType: app.state.mealType, mealCustomName: app.state.mealCustomName, feed: app.state.feed });
  if (app.activeSheet === 'kitchen') renderKitchenSheet();
}

function washDishes() {
  const spot = FURNITURE_SPOTS.sink[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'dishes';
  me.holdingPhone = false;
  me.bubble = 'Мою посуду 🫧🍽️';
  me.bubbleAt = Date.now();
  app.state.mealType = 'none';
  app.state.mealCustomName = '';
  boostLove(3);

  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'dishes', spot.rot, false);
  app.scene.updateDiningVisuals('none', app.state.candleLit);
  app.scene.spawnParticles('bubble', -6.35, 1.15, 4.35, 12);
  cozyAudio.playBubbles();
  selectRoomChip('kitchen');
  showToast('🫧 Посуда вымыта, стол чистый!');
  addFeed(`${me.name} помыл(а) посуду 🫧`);
  saveAndSync({ mealType: 'none', mealCustomName: '', feed: app.state.feed });
  closeSheet();
}

function tidyApartment() {
  const spot = FURNITURE_SPOTS.clean[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'clean';
  me.holdingPhone = false;
  me.bubble = 'Навожу уют 🧹✨';
  me.bubbleAt = Date.now();
  boostLove(4);

  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'clean', spot.rot, false);
  app.scene.spawnParticles('note', spot.x, 0.9, spot.z, 10);
  cozyAudio.playWater();
  showToast('🧹 Квартира сияет чистотой!');
  addFeed(`${me.name} наводит порядок в квартире 🧹✨`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

function sitAtDiningTable() {
  const spot = FURNITURE_SPOTS.dining[app.role];
  const me = app.state.characters[app.role];
  const dish = getActiveMealLabel();
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'dining';
  me.bubble = dish ? `Ем ${dish} 🍽️` : 'За столом 🍽️';
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'dining', spot.rot);
  cozyAudio.playPop(510);
  selectRoomChip('kitchen');
  showToast(dish ? `🍽️ Кушаем: ${dish}` : '🍽️ Сели за стол');
  addFeed(`${me.name} ${dish ? `ест ${dish}` : 'за обеденным столом'} 🍽️`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

function goMakeCoffee() {
  const spot = FURNITURE_SPOTS.coffee[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'coffee';
  me.bubble = 'Сделал(а) кофе ☕';
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'coffee', spot.rot);
  cozyAudio.playPop(600);
  selectRoomChip('kitchen');
  showToast('Ароматный кофе готов! ☕✨');
  addFeed(`${me.name} заварил(а) кофе ☕`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

function goToDesk() {
  const spot = FURNITURE_SPOTS.desk[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'desk';
  me.bubble = 'За ноутбуком 💻';
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'desk', spot.rot);
  cozyAudio.playPop(500);
  selectRoomChip('study');
  showToast('Уселись за рабочее место с ноутбуком 💻');
  addFeed(`${me.name} работает в кабинете за ноутбуком 💻`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

function readBook(bookObj) {
  const spot = FURNITURE_SPOTS.bookshelf[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'reading';
  me.bubble = `Читаю ${bookObj.emoji} ${bookObj.title}`;
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'reading', spot.rot);
  cozyAudio.playPop(520);
  selectRoomChip('study');
  showToast(`📚 Взяли книгу со стеллажа: ${bookObj.title}`);
  addFeed(`${me.name} читает ${bookObj.title} 📚`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

function takeBath() {
  const spot = FURNITURE_SPOTS.bath[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'bath';
  me.bubble = 'Тёплая ванна с пеной 🛁🫧';
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'bath', spot.rot);
  app.scene.spawnParticles('bubble', spot.x, 0.75, spot.z, 14);
  cozyAudio.playBubbles();
  selectRoomChip('bathroom');
  showToast('Релакс в тёплой ванне с пузырьками 🛁🫧');
  addFeed(`${me.name} принимает ванну с пеной 🛁🫧`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

function useToilet() {
  const spot = FURNITURE_SPOTS.toilet[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'toilet';
  me.bubble = 'Занято! 🙈🚽';
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'toilet', spot.rot);
  cozyAudio.playPop(420);
  selectRoomChip('bathroom');
  showToast('Зашли в туалет 🙈 (не подглядывать!)');
  addFeed(`${me.name} отошёл(ла) в туалет 🚽`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

function washFace() {
  const spot = FURNITURE_SPOTS.wash[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'wash';
  me.bubble = 'Чищу зубы и умываюсь 🪥✨';
  me.bubbleAt = Date.now();
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'wash', spot.rot);
  app.scene.spawnParticles('water', 2.95, 1.0, 3.65, 10);
  cozyAudio.playWater();
  selectRoomChip('bathroom');
  showToast('Свежесть и чистота! 🪥✨');
  addFeed(`${me.name} умывается у зеркала 🪥✨`);
  saveAndSync({ feed: app.state.feed });
  closeSheet();
}

// --- Cat Pet Actions 🐱 ---
function petCat() {
  const cat = app.state.cat;
  const me = app.state.characters[app.role];
  const now = Date.now();
  if (cat.activity !== 'bed') {
    const safe = findSafeFloorSpot(cat.x, cat.z);
    me.x = safe.x;
    me.z = safe.z;
    me.rot = Math.atan2(cat.x - safe.x, cat.z - safe.z);
    me.activity = 'idle';
    app.scene.characters[app.role].moveTo(me.x, me.z, 'idle', me.rot);
  }
  me.bubble = 'Хорошая киса 🐱🩷';
  me.bubbleAt = now;
  cat.activity = cat.activity === 'bed' || cat.activity === 'catbed' ? cat.activity : 'purr';
  cat.bubble = 'Муррр~ 💛';
  cat.bubbleAt = now;
  boostLove(4);

  app.scene.characters[app.role].triggerWave();
  app.scene.cat.triggerPurr();
  app.scene.spawnParticles('heart', cat.x, 0.8, cat.z, 12);
  cozyAudio.playPurr();
  showToast(`🐱 ${cat.name} мурлычет!`);
  addFeed(`${me.name} погладил(а) ${cat.name} 🐱💛`);
  saveAndSync({ cat: { ...cat }, feed: app.state.feed });
  if (app.activeSheet === 'cat') renderCatSheet();
}

function feedCat() {
  const cat = app.state.cat;
  const me = app.state.characters[app.role];
  const spot = FURNITURE_SPOTS.cat_bowl;
  const now = Date.now();
  cat.x = spot.x;
  cat.z = spot.z;
  cat.rot = spot.rot;
  cat.activity = 'eating';
  cat.hunger = 100;
  cat.lastFed = now;
  cat.bubble = 'Ням-ням! 🥣🐱';
  cat.bubbleAt = now;
  boostLove(4);

  app.scene.cat.moveTo(spot.x, spot.z, 'eating', spot.rot);
  app.scene.cat.triggerPurr();
  if (app.scene.catKibble) app.scene.catKibble.visible = true;
  app.scene.spawnParticles('heart', spot.x + 0.3, 0.65, spot.z, 8);
  cozyAudio.playMeow();
  showToast(`🥣 ${cat.name} кушает!`);
  addFeed(`${me.name} покормил(а) ${cat.name} 🥣🐱`);
  saveAndSync({ cat: { ...cat }, feed: app.state.feed });
  if (app.activeSheet === 'cat') renderCatSheet();
}

function callCatToLounge() {
  const cat = app.state.cat;
  const spot = FURNITURE_SPOTS.cat_lounge;
  const now = Date.now();
  cat.x = spot.x;
  cat.z = spot.z;
  cat.rot = spot.rot;
  cat.activity = 'catbed';
  cat.bubble = 'Мурр, в лежанке 🛋️💤';
  cat.bubbleAt = now;
  boostLove(4);

  app.scene.cat.moveTo(spot.x, spot.z, 'catbed', spot.rot);
  app.scene.cat.triggerPurr();
  app.scene.spawnParticles('heart', spot.x, 0.75, spot.z, 10);
  selectRoomChip('living');
  cozyAudio.playMeow();
  showToast(`🛋️ ${cat.name} легла в лежанку у дивана!`);
  addFeed(`${cat.name} устроилась в лежанке у торшера 🐱🛋️`);
  saveAndSync({ cat: { ...cat }, feed: app.state.feed });
  closeSheet();
}

function callCatToMe() {
  const me = app.state.characters[app.role];
  // Smart context: on sofa -> cat bed by floor lamp; on bed -> jumps onto bed!
  if (me.activity === 'sofa' || me.activity === 'sofa_cuddle') {
    callCatToLounge();
    return;
  }
  if (me.activity === 'bed' || me.activity === 'bed_cuddle') {
    callCatToBed();
    return;
  }

  const cat = app.state.cat;
  const now = Date.now();
  const safe = findSafeFloorSpot(me.x, me.z);
  cat.x = safe.x;
  cat.z = safe.z;
  cat.rot = Math.atan2(me.x - safe.x, me.z - safe.z);
  cat.activity = 'purr';
  cat.bubble = 'Мяу! Бегу! 🐾';
  cat.bubbleAt = now;
  me.bubble = 'Кис-кис! 🐱';
  me.bubbleAt = now;

  app.scene.cat.moveTo(cat.x, cat.z, 'purr', cat.rot);
  app.scene.cat.triggerPurr();
  cozyAudio.playMeow();
  showToast(`📣 ${cat.name} прибежала!`);
  saveAndSync({ cat: { ...cat } });
  closeSheet();
}

function callCatToBed() {
  const cat = app.state.cat;
  const spot = FURNITURE_SPOTS.cat_bed;
  const now = Date.now();
  cat.x = spot.x;
  cat.z = spot.z;
  cat.rot = spot.rot;
  cat.activity = 'bed';
  cat.bubble = 'Мурр, на кроватку 🛏️💤';
  cat.bubbleAt = now;
  boostLove(5);

  app.scene.cat.moveTo(spot.x, spot.z, 'bed', spot.rot);
  app.scene.cat.triggerPurr();
  app.scene.spawnParticles('heart', spot.x, 1.1, spot.z, 10);
  selectRoomChip('bedroom');
  cozyAudio.playMeow();
  showToast(`🛏️ ${cat.name} легла на кровать!`);
  addFeed(`${cat.name} прибежала и легла на кровать 🐱🛏️`);
  saveAndSync({ cat: { ...cat }, feed: app.state.feed });
  closeSheet();
}

function renderCatSheet() {
  const cat = app.state.cat;
  const hunger = computeCatHunger(cat);
  const body = $('sheet-body');
  body.innerHTML = `
    <div class="love-meter-card">
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
        <span>🐱 ${cat.name || 'Мурка'} • Сытость</span>
        <span>${hunger}%</span>
      </div>
      <div class="love-bar"><div class="love-fill" style="width:${hunger}%"></div></div>
    </div>
    <div class="action-grid cols-3">
      <button class="action-tile pink-glow" id="cat-pet">
        <span class="t-ico">🫳</span>
        <strong>Погладить</strong>
      </button>
      <button class="action-tile pink-glow" id="cat-feed">
        <span class="t-ico">🥣</span>
        <strong>Покормить</strong>
      </button>
      <button class="action-tile" id="cat-call">
        <span class="t-ico">📣</span>
        <strong>Кис-кис</strong>
      </button>
      <button class="action-tile pink-glow" id="cat-lounge">
        <span class="t-ico">🛋️</span>
        <strong>В лежанку</strong>
      </button>
      <button class="action-tile pink-glow" id="cat-bed">
        <span class="t-ico">🛏️</span>
        <strong>На кровать</strong>
      </button>
    </div>
    <div class="note-form">
      <input id="cat-name-in" type="text" maxlength="14" value="${(cat.name || 'Мурка').replace(/"/g, '&quot;')}" placeholder="Кличка" />
      <button id="cat-name-save" class="secondary-btn">OK</button>
    </div>
  `;
  body.querySelector('#cat-pet').onclick = petCat;
  body.querySelector('#cat-feed').onclick = feedCat;
  body.querySelector('#cat-call').onclick = callCatToMe;
  body.querySelector('#cat-lounge').onclick = callCatToLounge;
  body.querySelector('#cat-bed').onclick = callCatToBed;
  body.querySelector('#cat-name-save').onclick = () => {
    const v = body.querySelector('#cat-name-in').value.trim();
    if (!v) return;
    cat.name = v;
    saveAndSync({ cat: { ...cat } });
    renderCatSheet();
  };
}

function openCatSheet() {
  openSheet(`🐱 ${app.state.cat?.name || 'Мурка'}`, 'cat');
  renderCatSheet();
}

function doHugPartner() {
  const p = app.state.characters[partnerRole()];
  const me = app.state.characters[app.role];
  const offset = app.role === 'him' ? -0.78 : 0.78;
  me.x = Math.max(-6.4, Math.min(6.4, (p?.x ?? 0) + offset));
  me.z = Math.max(-4.5, Math.min(4.5, p?.z ?? -0.5));
  me.rot = app.role === 'him' ? Math.PI / 2 : -Math.PI / 2;
  me.activity = 'hug';
  me.bubble = 'Обнимашки! 🤗💚🩷';
  me.bubbleAt = Date.now();
  boostLove(5);

  app.scene.characters[app.role].moveTo(me.x, me.z, 'hug', me.rot);
  app.scene.characters[app.role].triggerWave();
  app.scene.characters[partnerRole()].triggerWave();
  app.scene.spawnParticles('heart', (me.x + (p?.x ?? 0)) / 2, 0.9, me.z, 16);
  cozyAudio.playHeart();
  showToast('Крепкие обнимашки! 💚🩷');
  addFeed(`${me.name} обнял(а) ${p?.name || 'половинку'} 🤗`);
  saveAndSync({ feed: app.state.feed });
}

function cycleLighting() {
  const order = ['morning', 'day', 'sunset', 'night', 'romantic'];
  const next = order[(order.indexOf(app.state.lighting || 'sunset') + 1) % order.length];
  app.state.lighting = next;
  app.scene.setLightingMood(next);
  cozyAudio.playLamp();
  showToast(`Атмосфера: ${LIGHTING_MOODS[next].label}`);
  saveAndSync({ lighting: next });
}

function toggleMusic() {
  app.state.vinylPlaying = !app.state.vinylPlaying;
  app.scene.vinylPlaying = app.state.vinylPlaying;
  cozyAudio.setMusic(app.state.vinylPlaying);
  showToast(app.state.vinylPlaying ? '🎵 Включили уютный Lo-Fi винил' : '🔇 Музыка на паузе');
  saveAndSync({ vinylPlaying: app.state.vinylPlaying });
}

function sendReaction(emoji, text) {
  const me = app.state.characters[app.role];
  me.bubble = `${emoji} ${text}`;
  me.bubbleAt = Date.now();
  boostLove(2);
  app.scene.characters[app.role].triggerWave();
  app.scene.spawnParticles('heart', me.x, 0.95, me.z, 8);
  cozyAudio.playHeart();
  $('reactions-bar').classList.add('hidden');
  addFeed(`${me.name}: ${emoji} ${text}`);
  saveAndSync({ feed: app.state.feed });
}

// --- Modal Sheets ---
function openSheet(title, sheetId) {
  app.activeSheet = sheetId;
  $('sheet-title').textContent = title;
  $('sheet-backdrop').classList.remove('hidden');
}

function closeSheet() {
  app.activeSheet = null;
  $('sheet-backdrop').classList.add('hidden');
}

// 1. Romance & Dates Sheet ❤️ (compact, icon-first)
function renderRomanceSheet() {
  const body = $('sheet-body');
  const love = app.state.loveScore || 35;
  let daysBadge = '';
  if (app.state.anniversaryDate) {
    const diff = Math.max(0, Math.floor((Date.now() - new Date(app.state.anniversaryDate).getTime()) / 86400000));
    daysBadge = ` • ${diff} дн. вместе`;
  }

  body.innerHTML = `
    <div class="love-meter-card">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;">
        <span>💕 Уют${daysBadge}</span>
        <span>${love}%</span>
      </div>
      <div class="love-bar"><div class="love-fill" style="width:${love}%"></div></div>
    </div>

    <div class="action-grid cols-3">
      <button class="action-tile pink-glow" id="rom-cuddle-tv">
        <span class="t-ico">💑</span>
        <strong>В обнимку</strong>
      </button>
      <button class="action-tile pink-glow" id="rom-dinner">
        <span class="t-ico">🕯️</span>
        <strong>При свечах</strong>
      </button>
      <button class="action-tile pink-glow" id="rom-dance">
        <span class="t-ico">💃</span>
        <strong>Танец</strong>
      </button>
      <button class="action-tile pink-glow" id="rom-bed">
        <span class="t-ico">🌙</span>
        <strong>Спать рядом</strong>
      </button>
      <button class="action-tile pink-glow" id="rom-tree">
        <span class="t-ico">🎄</span>
        <strong>К ёлке</strong>
      </button>
      <button class="action-tile" id="rom-bouquet">
        <span class="t-ico">💐</span>
        <strong>Букет</strong>
      </button>
    </div>

    <form class="note-form" id="compliment-form">
      <input type="text" id="compliment-input" maxlength="110" placeholder="Комплимент (или пусто = случайный)..." />
      <button type="submit" class="secondary-btn">💌</button>
    </form>

    <div style="font-size:12px;color:var(--muted);display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <span>📅 Мы вместе с:</span>
      <input type="date" id="anniv-date" value="${app.state.anniversaryDate || ''}" style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);color:#fff;border-radius:10px;padding:5px 8px;font-size:12px;" />
    </div>
  `;

  body.querySelector('#rom-cuddle-tv').onclick = () => startCuddleCinema(false);
  body.querySelector('#rom-dinner').onclick = () => startCandlelightDinner();
  body.querySelector('#rom-dance').onclick = startSlowDance;
  body.querySelector('#rom-bed').onclick = startCuddleBed;
  body.querySelector('#rom-tree').onclick = openTreeSheet;
  body.querySelector('#rom-bouquet').onclick = giftBouquet;
  body.querySelector('#compliment-form').onsubmit = (e) => {
    e.preventDefault();
    const inp = body.querySelector('#compliment-input');
    sendCompliment(inp.value);
    inp.value = '';
    renderRomanceSheet();
  };
  body.querySelector('#anniv-date').onchange = (e) => {
    app.state.anniversaryDate = e.target.value;
    saveAndSync({ anniversaryDate: e.target.value });
    renderRomanceSheet();
  };
}

function openRomanceSheet() {
  openSheet('❤️ Романтика', 'romance');
  renderRomanceSheet();
}

// 2. Kitchen & Dining Sheet 🍽️ (compact + custom cooking!)
function renderKitchenSheet() {
  const body = $('sheet-body');
  const dish = getActiveMealLabel();

  body.innerHTML = `
    <form class="note-form" id="custom-meal-form">
      <input type="text" id="custom-meal-in" maxlength="40" placeholder="Приготовить своё (блинчики, борщ...)" required />
      <button type="submit" class="secondary-btn">🍳</button>
    </form>
    ${dish ? `<div style="font-size:12px;color:var(--green);font-weight:700;">🍽️ На столе: ${dish.replace(/</g, '&lt;')}</div>` : ''}
    <button class="romance-btn" id="k-candle-dinner">🕯️ Ужин при свечах вдвоём</button>
    <div class="action-grid cols-3">
      <button class="action-tile" id="k-sit">
        <span class="t-ico">🍽️</span>
        <strong>За стол</strong>
      </button>
      <button class="action-tile" id="k-candle">
        <span class="t-ico">🕯️</span>
        <strong>${app.state.candleLit ? 'Свеча вкл' : 'Свеча выкл'}</strong>
      </button>
      <button class="action-tile" id="k-coffee">
        <span class="t-ico">☕</span>
        <strong>Кофе</strong>
      </button>
      <button class="action-tile" id="k-dishes">
        <span class="t-ico">🫧</span>
        <strong>Посуда</strong>
      </button>
      <button class="action-tile" id="k-fridge">
        <span class="t-ico">📝</span>
        <strong>Записки</strong>
      </button>
    </div>

    <div class="action-grid" id="meals-grid"></div>
  `;

  body.querySelector('#custom-meal-form').onsubmit = (e) => {
    e.preventDefault();
    const inp = body.querySelector('#custom-meal-in');
    if (inp.value.trim()) cookMeal('custom', inp.value);
    inp.value = '';
  };
  body.querySelector('#k-candle-dinner').onclick = () => startCandlelightDinner();
  body.querySelector('#k-sit').onclick = sitAtDiningTable;
  body.querySelector('#k-candle').onclick = () => {
    app.state.candleLit = !app.state.candleLit;
    app.scene.updateDiningVisuals(app.state.mealType, app.state.candleLit);
    cozyAudio.playLamp();
    saveAndSync({ candleLit: app.state.candleLit });
    renderKitchenSheet();
  };
  body.querySelector('#k-coffee').onclick = goMakeCoffee;
  body.querySelector('#k-dishes').onclick = washDishes;
  body.querySelector('#k-fridge').onclick = openFridgeSheet;

  const grid = body.querySelector('#meals-grid');
  MEALS_CATALOG.forEach((meal) => {
    const b = document.createElement('button');
    b.className = `action-tile ${app.state.mealType === meal.id ? 'pink-glow' : ''}`;
    b.innerHTML = `<span class="t-ico">${meal.emoji}</span><strong>${meal.name}</strong>`;
    b.onclick = () => cookMeal(meal.id);
    grid.appendChild(b);
  });
}

function openKitchenSheet() {
  openSheet('🍽️ Кухня', 'kitchen');
  renderKitchenSheet();
}

// 3. Bathroom Sheet 🛁 (compact)
function openBathroomSheet() {
  openSheet('🛁 Ванная', 'bathroom');
  const body = $('sheet-body');
  body.innerHTML = `
    <div class="action-grid cols-3">
      <button class="action-tile pink-glow" id="b-tub">
        <span class="t-ico">🛁</span>
        <strong>Ванна</strong>
      </button>
      <button class="action-tile" id="b-wash">
        <span class="t-ico">🪥</span>
        <strong>Умыться</strong>
      </button>
      <button class="action-tile" id="b-toilet">
        <span class="t-ico">🚽</span>
        <strong>Туалет</strong>
      </button>
    </div>
  `;
  body.querySelector('#b-tub').onclick = takeBath;
  body.querySelector('#b-wash').onclick = washFace;
  body.querySelector('#b-toilet').onclick = useToilet;
}

// 4. Home & Study Sheet 🏡 (compact everyday life)
function openHomeHubSheet() {
  openSheet('🏡 Дела', 'home');
  const body = $('sheet-body');
  const floorOn = app.state.floorLampOn !== false;
  const bedOn = app.state.bedLampOn !== false;
  body.innerHTML = `
    <div class="action-grid cols-3">
      <button class="action-tile" id="h-plants">
        <span class="t-ico">🌿</span>
        <strong>Цветы</strong>
      </button>
      <button class="action-tile" id="h-books">
        <span class="t-ico">📚</span>
        <strong>Книги</strong>
      </button>
      <button class="action-tile" id="h-desk">
        <span class="t-ico">💻</span>
        <strong>Ноутбук</strong>
      </button>
      <button class="action-tile" id="h-bed">
        <span class="t-ico">🛏️</span>
        <strong>Кровать</strong>
      </button>
      <button class="action-tile" id="h-clean">
        <span class="t-ico">🧹</span>
        <strong>Убраться</strong>
      </button>
      <button class="action-tile" id="h-tree">
        <span class="t-ico">🎄</span>
        <strong>Ёлка/Подарки</strong>
      </button>
      <button class="action-tile ${floorOn ? 'pink-glow' : ''}" id="h-flamp">
        <span class="t-ico">💡</span>
        <strong>Торшер ${floorOn ? 'вкл' : 'выкл'}</strong>
      </button>
      <button class="action-tile ${bedOn ? 'pink-glow' : ''}" id="h-blamp">
        <span class="t-ico">🕯️</span>
        <strong>Ночник ${bedOn ? 'вкл' : 'выкл'}</strong>
      </button>
      <button class="action-tile pink-glow" id="h-cat">
        <span class="t-ico">🐱</span>
        <strong>Кошка</strong>
      </button>
    </div>
  `;
  body.querySelector('#h-plants').onclick = openPlantsSheet;
  body.querySelector('#h-books').onclick = openBookshelfSheet;
  body.querySelector('#h-desk').onclick = goToDesk;
  body.querySelector('#h-bed').onclick = () => { closeSheet(); goLieOnBed(); };
  body.querySelector('#h-clean').onclick = tidyApartment;
  body.querySelector('#h-tree').onclick = openTreeSheet;
  body.querySelector('#h-flamp').onclick = toggleFloorLamp;
  body.querySelector('#h-blamp').onclick = toggleBedLamp;
  body.querySelector('#h-cat').onclick = openCatSheet;
}

function openBookshelfSheet() {
  openSheet('📚 Книги', 'books');
  const body = $('sheet-body');
  body.innerHTML = '';
  BOOKS_CATALOG.forEach((bk) => {
    const row = document.createElement('div');
    row.className = 'plant-row';
    row.innerHTML = `<strong>${bk.emoji} ${bk.title}</strong><button class="secondary-btn">📖</button>`;
    row.querySelector('button').onclick = () => readBook(bk);
    body.appendChild(row);
  });
}

function renderPlantsSheet() {
  const body = $('sheet-body');
  body.innerHTML = '';
  Object.values(PLANT_INFO).forEach((info) => {
    const water = computeHydration(app.state.plants?.[info.id]);
    const row = document.createElement('div');
    row.className = 'plant-row';
    row.innerHTML = `
      <div>
        <strong>${info.emoji} ${info.name} • ${water}%</strong>
        <div class="water-bar"><div class="water-fill" style="width:${water}%"></div></div>
      </div>
      <button class="secondary-btn">💧 Полить</button>
    `;
    row.querySelector('button').addEventListener('click', () => waterPlant(info.id));
    body.appendChild(row);
  });
}

function openPlantsSheet() {
  openSheet('🌿 Цветы', 'plants');
  renderPlantsSheet();
}

function renderReelsSheet() {
  const body = $('sheet-body');
  const idx = app.state.tvReelIndex || 0;
  const reel = REELS_CATALOG[idx % REELS_CATALOG.length];
  const links = app.state.sharedLinks || [];

  const me = app.state.characters[app.role];
  body.innerHTML = `
    <div class="action-grid">
      <button class="romance-btn" id="reel-cuddle-btn" style="padding:10px 8px;font-size:13px;">💑 В обнимку</button>
      <button class="secondary-btn" id="reel-phone-here" style="font-size:13px;">${me?.holdingPhone ? '📱 Убрать тел.' : '📱 Смотреть тут'}</button>
    </div>
    <div class="reel-card" style="background:${reel.gradient};min-height:170px;padding:16px;">
      <span class="reel-tag">${reel.tag} • ${(idx % REELS_CATALOG.length) + 1}/${REELS_CATALOG.length}</span>
      <div class="reel-emoji" style="font-size:44px;margin:4px 0;">${reel.emoji}</div>
      <h3>${reel.title}</h3>
    </div>
    <div class="reel-controls">
      <button class="secondary-btn" id="reel-prev">⬅️</button>
      <button class="secondary-btn" id="reel-like">❤️</button>
      <button class="secondary-btn" id="reel-next">➡️</button>
    </div>
    <form class="note-form" id="reel-link-form">
      <input type="url" id="reel-url-input" placeholder="Ссылка на рилс / видео..." required />
      <button type="submit" class="secondary-btn">➕</button>
    </form>
    <div id="shared-links-list" style="display:flex;flex-direction:column;gap:8px;"></div>
  `;

  body.querySelector('#reel-cuddle-btn').onclick = () => startCuddleCinema(false);
  body.querySelector('#reel-phone-here').onclick = () => {
    togglePhone();
    renderReelsSheet();
  };
  body.querySelector('#reel-prev').onclick = () => {
    app.state.tvReelIndex = (idx - 1 + REELS_CATALOG.length) % REELS_CATALOG.length;
    app.scene.tvReelIndex = app.state.tvReelIndex;
    app.state.tvMode = 'reels';
    app.scene.tvMode = 'reels';
    cozyAudio.playPop(440);
    saveAndSync({ tvReelIndex: app.state.tvReelIndex, tvPlaying: true, tvMode: 'reels' });
    renderReelsSheet();
  };
  body.querySelector('#reel-next').onclick = () => {
    app.state.tvReelIndex = (idx + 1) % REELS_CATALOG.length;
    app.scene.tvReelIndex = app.state.tvReelIndex;
    app.state.tvMode = 'reels';
    app.scene.tvMode = 'reels';
    cozyAudio.playPop(580);
    saveAndSync({ tvReelIndex: app.state.tvReelIndex, tvPlaying: true, tvMode: 'reels' });
    renderReelsSheet();
  };
  body.querySelector('#reel-like').onclick = () => {
    const me = app.state.characters[app.role];
    app.scene.spawnParticles('heart', me.x, 1.0, me.z, 10);
    cozyAudio.playHeart();
    showToast('Лайк отправлен! ❤️');
  };

  body.querySelector('#reel-link-form').onsubmit = (e) => {
    e.preventDefault();
    const val = body.querySelector('#reel-url-input').value.trim();
    if (!val) return;
    app.state.sharedLinks = app.state.sharedLinks || [];
    app.state.sharedLinks.unshift({ id: `l_${Date.now()}`, url: val, author: app.role, at: Date.now() });
    app.state.sharedLinks = app.state.sharedLinks.slice(0, 12);
    addFeed(`${app.state.characters[app.role].name} скинул(а) рилс для просмотра 🎬`);
    saveAndSync({ sharedLinks: app.state.sharedLinks, feed: app.state.feed });
    renderReelsSheet();
  };

  const listEl = body.querySelector('#shared-links-list');
  if (links.length) {
    links.forEach((lk) => {
      const item = document.createElement('div');
      item.className = 'link-item';
      const authorName = app.state.characters[lk.author]?.name || (lk.author === 'him' ? 'Он' : 'Она');
      item.innerHTML = `
        <div class="note-author ${lk.author}">${authorName}</div>
        <a href="${lk.url}" target="_blank" rel="noopener noreferrer" style="color:#93c5fd;font-size:12.5px;word-break:break-all;">${lk.url}</a>
      `;
      listEl.appendChild(item);
    });
  }
}

function openReelsSheet() {
  openSheet('🎬 Кино и Рилсы', 'reels');
  renderReelsSheet();
}

function renderFridgeSheet(preserveInput = false) {
  const body = $('sheet-body');
  const notes = app.state.notes || [];
  let form = body.querySelector('#note-form');

  // Only build the form once so remote updates NEVER wipe what you are typing or close the iPhone keyboard!
  if (!preserveInput || !form) {
    const prevValue = body.querySelector('#note-input')?.value || '';
    body.innerHTML = `
      <form class="note-form" id="note-form">
        <input type="text" id="note-input" maxlength="120" placeholder="Новая записка..." required />
        <button type="submit" class="secondary-btn">➕</button>
      </form>
      <div id="notes-list" style="display:flex;flex-direction:column;gap:8px;"></div>
      <div style="margin-top:4px;font-size:12px;font-weight:700;color:var(--muted);">📜 События</div>
      <div id="feed-list" style="display:flex;flex-direction:column;gap:6px;"></div>
    `;
    const input = body.querySelector('#note-input');
    if (prevValue) input.value = prevValue;

    form = body.querySelector('#note-form');
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      app.state.notes = app.state.notes || [];
      app.state.notes.unshift({ id: `n_${Date.now()}`, author: app.role, text, createdAt: Date.now() });
      app.state.notes = app.state.notes.slice(0, 20);
      app.scene.updateFridgeNotesVisual(app.state.notes);
      boostLove(3);
      cozyAudio.playPop(620);
      input.value = '';
      addFeed(`${app.state.characters[app.role].name} оставил(а) записку на холодильнике 📝`);
      saveAndSync({ notes: app.state.notes, feed: app.state.feed });
      renderFridgeSheet(true);
    };
  }

  const list = body.querySelector('#notes-list');
  list.innerHTML = '';
  notes.forEach((n) => {
    const el = document.createElement('div');
    el.className = 'note-item';
    const who = app.state.characters[n.author]?.name || (n.author === 'him' ? 'Он' : 'Она');
    el.innerHTML = `
      <div>
        <div class="note-author ${n.author}">${who}</div>
        <div style="font-size:14px;">${n.text.replace(/</g, '&lt;')}</div>
      </div>
      <button class="close-btn" style="width:26px;height:26px;font-size:12px;">✕</button>
    `;
    el.querySelector('button').onclick = () => {
      app.state.notes = app.state.notes.filter((x) => x.id !== n.id);
      app.scene.updateFridgeNotesVisual(app.state.notes);
      saveAndSync({ notes: app.state.notes });
      renderFridgeSheet(true);
    };
    list.appendChild(el);
  });

  const feedEl = body.querySelector('#feed-list');
  feedEl.innerHTML = '';
  (app.state.feed || []).slice(0, 10).forEach((f) => {
    const d = document.createElement('div');
    d.className = 'feed-item';
    d.style.fontSize = '12.5px';
    d.innerHTML = `${f.text.replace(/</g, '&lt;')} <span style="color:var(--muted);">• ${formatTimeAgo(f.at)}</span>`;
    feedEl.appendChild(d);
  });
}

function openFridgeSheet() {
  const spot = FURNITURE_SPOTS.fridge[app.role];
  const me = app.state.characters[app.role];
  me.x = spot.x;
  me.z = spot.z;
  me.rot = spot.rot;
  me.activity = 'idle';
  app.scene.characters[app.role].moveTo(spot.x, spot.z, 'idle', spot.rot);
  saveAndSync();
  openSheet('📝 Записки', 'fridge');
  renderFridgeSheet();
}

function openProfileSheet() {
  openSheet('👤 Профиль', 'profile');
  const me = app.state.characters[app.role];
  const body = $('sheet-body');
  body.innerHTML = `
    <div class="note-form">
      <input id="profile-name-in" type="text" maxlength="18" value="${(me.name || '').replace(/"/g, '&quot;')}" placeholder="Имя" />
      <button id="profile-name-save" class="secondary-btn">OK</button>
    </div>
    <div class="acc-grid" id="acc-grid"></div>
    <button id="btn-switch-acc" class="secondary-btn">🔄 Сменить аккаунт</button>
  `;

  body.querySelector('#profile-name-save').onclick = () => {
    const val = body.querySelector('#profile-name-in').value.trim();
    if (!val) return;
    me.name = val;
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ role: app.role, roomCode: app.roomCode, name: val }));
    saveAndSync();
    showToast(`Имя обновлено: ${val}`);
  };

  const grid = body.querySelector('#acc-grid');
  ACCESSORIES.forEach((acc) => {
    const b = document.createElement('button');
    b.className = `acc-btn ${me.accessory === acc.id ? 'active' : ''}`;
    b.textContent = acc.label;
    b.onclick = () => {
      me.accessory = acc.id;
      app.scene.characters[app.role].setAccessory(acc.id);
      cozyAudio.playPop(540);
      saveAndSync();
      openProfileSheet();
    };
    grid.appendChild(b);
  });

  body.querySelector('#btn-switch-acc').onclick = () => {
    closeSheet();
    $('login-screen').classList.remove('hidden');
  };
}

function openInstallSheet() {
  openSheet('📲 Установка', 'install');
  const body = $('sheet-body');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

  body.innerHTML = `
    ${isStandalone ? `<div class="install-box" style="border-color:var(--green);">✅ <strong>Уже установлено!</strong></div>` : ''}
    <div class="install-box">
      <h3>🍎 iPhone (Safari)</h3>
      <div>Поделиться → <strong>«На экран „Домой“»</strong></div>
    </div>
    <div class="install-box">
      <h3>🤖 Android (Chrome)</h3>
      <div>Меню ⋮ → <strong>«Установить приложение»</strong></div>
      <button id="btn-android-pwa" class="primary-btn" style="margin-top:10px;">Установить 📲</button>
    </div>
  `;

  body.querySelector('#btn-android-pwa').onclick = async () => {
    if (app.deferredInstallPrompt) {
      app.deferredInstallPrompt.prompt();
      await app.deferredInstallPrompt.userChoice;
      app.deferredInstallPrompt = null;
    } else {
      showToast('В Chrome нажми ⋮ → «Установить приложение»');
    }
  };
}

// --- 3D Scene Tap Router ---
function handleSceneTap(userData, point) {
  $('reactions-bar').classList.add('hidden');
  if (userData.type === 'floor') walkToFloor(point);
  else if (userData.type === 'bed') goLieOnBed();
  else if (userData.type === 'sofa') goWatchReels(true);
  else if (userData.type === 'romance') openRomanceSheet();
  else if (userData.type === 'plant') waterPlant(userData.id);
  else if (userData.type === 'fridge') openFridgeSheet();
  else if (userData.type === 'stove' || userData.type === 'dining') openKitchenSheet();
  else if (userData.type === 'coffee') goMakeCoffee();
  else if (userData.type === 'desk') goToDesk();
  else if (userData.type === 'bookshelf') openBookshelfSheet();
  else if (userData.type === 'bath') takeBath();
  else if (userData.type === 'toilet') useToilet();
  else if (userData.type === 'wash') washFace();
  else if (userData.type === 'tree') openTreeSheet();
  else if (userData.type === 'cat') openCatSheet();
  else if (userData.type === 'cat_bowl') feedCat();
  else if (userData.type === 'cat_lounge') callCatToLounge();
  else if (userData.type === 'vinyl') toggleMusic();
  else if (userData.type === 'floor_lamp') toggleFloorLamp();
  else if (userData.type === 'bed_lamp') toggleBedLamp();
  else if (userData.type === 'window_sky' || userData.type === 'lamp') cycleLighting();
  else if (userData.type === 'character') {
    if (userData.id === partnerRole()) doHugPartner();
    else {
      app.scene.characters[app.role].triggerWave();
      cozyAudio.playPop(640);
    }
  }
}

// --- Boot & Login ---
async function enterApartment(role, roomCode, displayName) {
  app.role = role;
  app.roomCode = (roomCode || 'HOME2').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'HOME2';

  if (app.sync) app.sync.destroy();
  app.sync = new SyncClient(app.roomCode, (newState, mode) => {
    app.syncMode = mode;
    applyStateToScene(newState);
  });

  const { state, mode } = await app.sync.init();
  app.syncMode = mode;
  app.state = ensureRoomDefaults(state);

  const me = app.state.characters[app.role];
  if (displayName && displayName.trim()) me.name = displayName.trim();
  me.lastSeen = Date.now();

  localStorage.setItem(PROFILE_KEY, JSON.stringify({ role: app.role, roomCode: app.roomCode, name: me.name }));

  if (!app.scene) {
    app.scene = new ApartmentScene($('scene-container'), {
      onTap: handleSceneTap,
      onFrame: updateFloatingLabels,
    });
  }

  applyStateToScene(app.state);
  app.loggedIn = true;
  app.lastShownEventId = app.state.lastEvent?.id || null;
  app.lastPlayerRoom = detectRoomAt(me.x, me.z);
  app.scene.setFollowRole(app.role);
  refreshNotifyButton();
  saveAndSync();

  $('login-screen').classList.add('hidden');
  $('top-hud').classList.remove('hidden');
  $('room-strip').classList.remove('hidden');
  $('bottom-dock').classList.remove('hidden');
  $('btn-phone-fab').classList.remove('hidden');
  $('btn-cat-fab').classList.remove('hidden');
  showToast(`Добро пожаловать домой, ${me.name}! 🏡`);

  clearInterval(app.heartbeatTimer);
  app.heartbeatTimer = setInterval(() => {
    if (!document.hidden) saveAndSync();
  }, 15000);
}

function setupUI() {
  const rBar = $('reactions-bar');
  REACTIONS.forEach((r) => {
    const btn = document.createElement('button');
    btn.className = 'react-chip';
    btn.textContent = `${r.emoji} ${r.text}`;
    btn.onclick = () => sendReaction(r.emoji, r.text);
    rBar.appendChild(btn);
  });

  let selectedRole = 'him';
  const saved = (() => {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch { return null; }
  })();

  if (saved) {
    selectedRole = saved.role || 'him';
    $('input-room-code').value = saved.roomCode || 'HOME2';
    $('input-display-name').value = saved.name || '';
  }

  const updateRoleUI = () => {
    $('pick-him').classList.toggle('active', selectedRole === 'him');
    $('pick-her').classList.toggle('active', selectedRole === 'her');
  };
  updateRoleUI();

  $('pick-him').onclick = () => { selectedRole = 'him'; updateRoleUI(); };
  $('pick-her').onclick = () => { selectedRole = 'her'; updateRoleUI(); };

  $('btn-enter-home').onclick = () => {
    enterApartment(selectedRole, $('input-room-code').value, $('input-display-name').value);
  };

  $('btn-account').onclick = openProfileSheet;
  $('btn-notify').onclick = toggleNotifications;
  $('btn-light').onclick = cycleLighting;
  refreshNotifyButton();
  $('btn-music').onclick = toggleMusic;
  $('btn-install').onclick = openInstallSheet;
  $('btn-phone-fab').onclick = () => togglePhone();
  $('btn-cat-fab').onclick = openCatSheet;
  $('btn-cat-label').onclick = openCatSheet;
  $('gift-alert-pill').onclick = () => { selectRoomChip('living'); openTreeSheet(); };
  $('btn-tree-gift-badge').onclick = () => { selectRoomChip('living'); openTreeSheet(); };
  $('btn-camera').onclick = () => {
    const next = !app.scene.topDownMode;
    app.scene.setTopDownView(next);
    $('btn-camera').classList.toggle('active', next);
    showToast(next ? '📐 Вид прямо сверху' : '🏠 Общий 3D-вид квартиры');
  };

  document.querySelectorAll('.room-chip').forEach((chip) => {
    chip.onclick = () => selectRoomChip(chip.dataset.room);
  });

  document.querySelectorAll('.dock-btn').forEach((btn) => {
    btn.onclick = () => {
      const act = btn.dataset.action;
      if (act === 'romance') openRomanceSheet();
      else if (act === 'reels') openReelsSheet();
      else if (act === 'kitchen') openKitchenSheet();
      else if (act === 'bathroom') openBathroomSheet();
      else if (act === 'home') openHomeHubSheet();
      else if (act === 'reactions') $('reactions-bar').classList.toggle('hidden');
    };
  });

  $('sheet-close').onclick = closeSheet;
  $('sheet-backdrop').onclick = (e) => {
    if (e.target === $('sheet-backdrop')) closeSheet();
  };

  app.scene = new ApartmentScene($('scene-container'), {
    onTap: handleSceneTap,
    onFrame: updateFloatingLabels,
  });
  app.scene.setLightingMood('sunset');
  app.scene.updateDiningVisuals('pasta', true);
  app.scene.hasBouquet = true;
}

setupUI();
