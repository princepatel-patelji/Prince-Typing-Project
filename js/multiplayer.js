/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/multiplayer.js
   REAL Supabase-Connected Private Friend Racing & Invitation System.
   - ZERO fake players, ZERO simulated bots, ZERO local-only fakes.
   - Unique 6-character room codes + copyable ?room=XXXXXX invite link.
   - Confirmed online presence via Supabase Realtime Presence.
   - Real invitation cards (pending / accept / decline / expired).
   - Synchronized countdown via rooms.starts_at server timestamp.
   - Live opponent progress & customized vehicles on multi-lane track.
   - Server-atomic finish_multiplayer_race RPC winner synchronization.
   - Reconnection & automatic resync handling.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  let currentRoom = null;
  let participants = [];
  let roomChannel = null;
  let lobbyChannel = null;
  let inviteChannel = null;
  let onlineUsers = new Map(); // userId -> { userId, username, displayName, vehicleId }
  let invitations = [];
  let countdownTimer = null;
  let syncTimer = null;
  let lastBroadcastMs = 0;
  let lastDbSyncMs = 0;
  let mpRaceActive = false;
  let hooks = {}; // { getState, showToast, openAuth, launchRace, onWinner, onRoomInvite }

  function init(h) {
    hooks = h || {};
    if (KD.Cloud && KD.Cloud.Realtime) {
      KD.Cloud.Realtime.onStatusChange((status) => {
        const dot = document.getElementById('mp-conn-status');
        if (!dot) return;
        const map = {
          online: 'Realtime Connected',
          connecting: 'Connecting to Realtime…',
          reconnecting: 'Reconnecting… Resyncing',
          offline: 'Offline'
        };
        dot.textContent = map[status] || status;
        dot.dataset.status = status;
        if (status === 'online' && currentRoom) {
          resyncRoom();
        }
      });
    }
  }

  function isReady() {
    return KD.Cloud && KD.Cloud.isConfigured() && KD.Cloud.isAuthenticated();
  }

  function myUserId() {
    const u = KD.Cloud.getUser();
    return u ? u.id : '';
  }

  function connectLobby() {
    if (!isReady()) {
      render();
      return;
    }
    const st = hooks.getState();
    const uid = myUserId();
    if (!lobbyChannel) {
      lobbyChannel = KD.Cloud.Realtime.subscribe('keydrift-lobby', {
        track: {
          userId: uid,
          username: st.profile.username,
          displayName: st.profile.displayName,
          vehicleId: st.garage.selectedVehicle,
          ts: Date.now()
        }
      });
      lobbyChannel.onPresence((presState) => {
        onlineUsers = new Map();
        Object.keys(presState || {}).forEach((key) => {
          const metas = presState[key] && presState[key].metas;
          const m = Array.isArray(metas) && metas.length ? metas[0] : null;
          if (!m || !m.userId) return;
          onlineUsers.set(m.userId, m);
        });
        renderOnlineFriends();
      });
    }
    if (!inviteChannel && uid) {
      inviteChannel = KD.Cloud.Realtime.subscribe(`invites-${uid}`, {
        pgFilter: { event: '*', schema: 'public', table: 'room_invitations', filter: `to_user_id=eq.${uid}` }
      });
      inviteChannel.onBroadcast('invite', () => {
        refreshInvitations();
      });
      inviteChannel.onPostgres(() => {
        refreshInvitations();
      });
    }
    refreshInvitations();
    render();
  }

  function disconnectAll() {
    clearTimers();
    if (roomChannel) { roomChannel.leave(); roomChannel = null; }
    if (lobbyChannel) { lobbyChannel.leave(); lobbyChannel = null; }
    if (inviteChannel) { inviteChannel.leave(); inviteChannel = null; }
    onlineUsers = new Map();
    currentRoom = null;
    participants = [];
    mpRaceActive = false;
  }

  function clearTimers() {
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
  }

  async function refreshInvitations() {
    if (!isReady()) return;
    try {
      const rows = await KD.Cloud.fetchMyInvitations();
      const prevPendingIds = new Set(invitations.filter((i) => i.status === 'pending').map((i) => i.id));
      invitations = rows || [];
      const uid = myUserId();
      const brandNew = invitations.find((i) => i.to_user_id === uid && i.status === 'pending' && !prevPendingIds.has(i.id) && new Date(i.expires_at).getTime() > Date.now());
      if (brandNew && hooks.showToast) {
        hooks.showToast(`Race invite from ${brandNew.from_display_name} — Room ${brandNew.room_code}`, 5000);
      }
      renderInvitations();
    } catch (e) {}
  }

  async function createPrivateRoom(durationSec, difficulty) {
    if (!KD.Cloud.isConfigured()) {
      hooks.showToast('Configure Supabase first to use private multiplayer rooms.');
      return;
    }
    if (!KD.Cloud.isAuthenticated()) {
      hooks.openAuth('login');
      return;
    }
    const st = hooks.getState();
    const count = Math.max(25, Math.min(90, Math.round(durationSec * 1.1)));
    const passage = KD.Data.generateWords('en200', count, { difficulty: difficulty || 'medium', punct: false, nums: false }).join(' ');
    const livery = KD.Vehicles.getLivery(st.garage.selectedVehicle, st.garage.vehicleCustom);

    try {
      const room = await KD.Cloud.createRoom({
        durationSec,
        difficulty: difficulty || 'medium',
        passageText: passage,
        vehicleId: st.garage.selectedVehicle,
        vehicleLivery: livery
      });
      await enterRoom(room);
      hooks.showToast(`Room ${room.code} created! Share the code or invite link.`);
    } catch (err) {
      hooks.showToast(err.message || 'Could not create room.');
    }
  }

  async function joinRoom(code) {
    if (!KD.Cloud.isConfigured()) {
      hooks.showToast('Configure Supabase first to join multiplayer rooms.');
      return;
    }
    if (!KD.Cloud.isAuthenticated()) {
      hooks.openAuth('login');
      return;
    }
    const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length !== 6) {
      hooks.showToast('Enter a valid 6-character room code.');
      return;
    }
    const st = hooks.getState();
    const livery = KD.Vehicles.getLivery(st.garage.selectedVehicle, st.garage.vehicleCustom);
    try {
      const room = await KD.Cloud.joinRoomByCode({
        code: clean,
        vehicleId: st.garage.selectedVehicle,
        vehicleLivery: livery
      });
      await enterRoom(room);
      hooks.showToast(`Joined room ${room.code}!`);
    } catch (err) {
      hooks.showToast(err.message || 'Could not join room.');
    }
  }

  async function enterRoom(room) {
    if (roomChannel) { roomChannel.leave(); roomChannel = null; }
    clearTimers();
    currentRoom = room;
    mpRaceActive = false;
    await resyncRoom();

    roomChannel = KD.Cloud.Realtime.subscribe(`room-${room.code}`, {
      pgFilter: { event: '*', schema: 'public', table: 'room_participants', filter: `room_id=eq.${room.id}` }
    });

    roomChannel.onBroadcast('progress', (p) => {
      if (!p || !p.userId) return;
      const idx = participants.findIndex((x) => x.user_id === p.userId);
      if (idx >= 0) {
        participants[idx] = Object.assign({}, participants[idx], {
          progress_pct: p.progressPct,
          net_wpm: p.netWpm,
          raw_wpm: p.rawWpm,
          accuracy: p.accuracy,
          errors: p.errors,
          vehicle_id: p.vehicleId || participants[idx].vehicle_id,
          vehicle_livery: p.vehicleLivery || participants[idx].vehicle_livery
        });
        renderTrackAndParticipants();
      } else {
        resyncRoom();
      }
    });

    roomChannel.onBroadcast('state_change', () => {
      resyncRoom();
    });

    roomChannel.onPostgres(() => {
      resyncRoom();
    });

    // Backup light poll for networks that throttle WebSockets
    syncTimer = setInterval(() => {
      if (currentRoom && !document.hidden) resyncRoom();
    }, 3500);

    render();
  }

  async function resyncRoom() {
    if (!currentRoom || !isReady()) return;
    try {
      const data = await KD.Cloud.fetchRoomState(currentRoom.id);
      if (!data.room) return;
      const prevStatus = currentRoom.status;
      currentRoom = data.room;
      participants = data.participants || [];
      render();

      if (currentRoom.status === 'countdown' && prevStatus !== 'countdown') {
        beginSynchronizedCountdown();
      } else if (currentRoom.status === 'finished' && prevStatus !== 'finished') {
        clearInterval(countdownTimer); countdownTimer = null;
        mpRaceActive = false;
        if (hooks.onWinner) hooks.onWinner(currentRoom, participants);
      } else if (currentRoom.status === 'cancelled') {
        clearTimers();
        mpRaceActive = false;
        hooks.showToast('This racing room was cancelled by the host.');
      }
    } catch (e) {}
  }

  async function toggleReady() {
    if (!currentRoom || !isReady()) return;
    const me = participants.find((p) => p.user_id === myUserId());
    if (!me) return;
    try {
      await KD.Cloud.updateParticipantState(currentRoom.id, { is_ready: !me.is_ready });
      if (roomChannel) roomChannel.sendBroadcast('state_change', { type: 'ready' });
      await resyncRoom();
    } catch (e) {
      hooks.showToast('Could not update ready state.');
    }
  }

  async function syncVehicleToRoom() {
    if (!currentRoom || !isReady() || currentRoom.status !== 'lobby') return;
    const st = hooks.getState();
    const livery = KD.Vehicles.getLivery(st.garage.selectedVehicle, st.garage.vehicleCustom);
    try {
      await KD.Cloud.updateParticipantState(currentRoom.id, {
        vehicle_id: st.garage.selectedVehicle,
        vehicle_livery: livery
      });
      if (roomChannel) roomChannel.sendBroadcast('state_change', { type: 'vehicle' });
      await resyncRoom();
    } catch (e) {}
  }

  async function hostStartRace() {
    if (!currentRoom || currentRoom.host_id !== myUserId()) return;
    if (participants.length < 1) return;
    try {
      const updated = await KD.Cloud.startRoomCountdown(currentRoom.id);
      currentRoom = updated;
      if (roomChannel) roomChannel.sendBroadcast('state_change', { type: 'countdown', startsAt: updated.starts_at });
      beginSynchronizedCountdown();
      render();
    } catch (err) {
      hooks.showToast(err.message || 'Could not start race.');
    }
  }

  function beginSynchronizedCountdown() {
    clearInterval(countdownTimer);
    if (!currentRoom || !currentRoom.starts_at) return;
    const targetMs = new Date(currentRoom.starts_at).getTime();
    mpRaceActive = true;

    // Launch typing stage locked to exact room passage
    if (hooks.launchRace) hooks.launchRace(currentRoom);

    const banner = document.getElementById('mp-countdown-banner');
    const tick = () => {
      const remMs = targetMs - Date.now();
      if (remMs > 0) {
        const s = Math.ceil(remMs / 1000);
        if (banner) { banner.hidden = false; banner.textContent = `Starting in ${s}… Get ready!`; }
      } else {
        clearInterval(countdownTimer); countdownTimer = null;
        if (banner) { banner.hidden = false; banner.textContent = 'GO! Type faster!'; }
        setTimeout(() => { if (banner) banner.hidden = true; }, 1400);
        KD.TypingEngine.unlockAndStart(targetMs);
        if (currentRoom && currentRoom.host_id === myUserId()) {
          KD.Cloud.markRoomRacing(currentRoom.id).catch(() => {});
        }
      }
    };
    tick();
    countdownTimer = setInterval(tick, 120);
  }

  function broadcastProgress(snap) {
    if (!currentRoom || !mpRaceActive) return;
    const now = Date.now();
    const st = hooks.getState();
    const uid = myUserId();
    const livery = KD.Vehicles.getLivery(st.garage.selectedVehicle, st.garage.vehicleCustom);

    // Update local view immediately
    const meIdx = participants.findIndex((p) => p.user_id === uid);
    if (meIdx >= 0) {
      participants[meIdx] = Object.assign({}, participants[meIdx], {
        progress_pct: snap.progressPct,
        net_wpm: snap.netWpm,
        raw_wpm: snap.rawWpm,
        accuracy: snap.accuracy,
        errors: snap.errors,
        vehicle_id: st.garage.selectedVehicle,
        vehicle_livery: livery
      });
      renderTrackAndParticipants();
    }

    // Fast WebSocket broadcast (~3.5Hz)
    if (roomChannel && now - lastBroadcastMs >= 280) {
      lastBroadcastMs = now;
      roomChannel.sendBroadcast('progress', {
        userId: uid,
        progressPct: Number(snap.progressPct.toFixed(2)),
        netWpm: snap.netWpm,
        rawWpm: snap.rawWpm,
        accuracy: snap.accuracy,
        errors: snap.errors,
        vehicleId: st.garage.selectedVehicle,
        vehicleLivery: livery
      });
    }

    // Periodic DB persistence (resync fallback every 2s)
    if (now - lastDbSyncMs >= 2000) {
      lastDbSyncMs = now;
      KD.Cloud.updateParticipantState(currentRoom.id, {
        progress_pct: Math.min(100, Number(snap.progressPct.toFixed(2))),
        net_wpm: Math.max(0, Math.min(350, Math.round(snap.netWpm))),
        raw_wpm: Math.max(0, Math.min(400, Math.round(snap.rawWpm))),
        accuracy: Math.max(0, Math.min(100, Number(snap.accuracy))),
        errors: Math.max(0, Math.round(snap.errors))
      }).catch(() => {});
    }
  }

  async function reportFinish(res) {
    if (!currentRoom || !isReady()) return null;
    mpRaceActive = false;
    try {
      await KD.Cloud.updateParticipantState(currentRoom.id, {
        progress_pct: Math.min(100, Number(res.progressPct.toFixed(2))),
        net_wpm: Math.max(0, Math.min(350, Math.round(res.netWpm))),
        raw_wpm: Math.max(0, Math.min(400, Math.round(res.rawWpm))),
        accuracy: Math.max(0, Math.min(100, Number(res.accuracy))),
        errors: Math.max(0, Math.round(res.errors)),
        finished_at: new Date().toISOString(),
        finish_time_sec: Number(res.elapsedSec.toFixed(2))
      });

      // Server-atomic deterministic winner decision
      const finalized = await KD.Cloud.finishMultiplayerRace(currentRoom.id);
      if (finalized) currentRoom = finalized;
      if (roomChannel) roomChannel.sendBroadcast('state_change', { type: 'finished' });
      await resyncRoom();
      return currentRoom;
    } catch (err) {
      hooks.showToast(`Sync issue finalizing result: ${err.message}`);
      return null;
    }
  }

  async function leaveCurrentRoom() {
    if (!currentRoom) return;
    const old = currentRoom;
    clearTimers();
    if (roomChannel) { roomChannel.leave(); roomChannel = null; }
    mpRaceActive = false;
    currentRoom = null;
    participants = [];
    try {
      if (old.host_id === myUserId() && old.status === 'lobby') await KD.Cloud.cancelRoom(old.id);
      else await KD.Cloud.leaveRoom(old.id);
    } catch (e) {}
    render();
  }

  async function invitePlayerByUsername(username) {
    if (!currentRoom || !isReady()) {
      hooks.showToast('Create or join a room first before inviting friends.');
      return;
    }
    const clean = String(username || '').trim().toLowerCase().replace(/^@/, '');
    if (clean.length < 3) { hooks.showToast('Enter a valid friend username.'); return; }
    try {
      const target = await KD.Cloud.findPublicPlayerByUsername(clean);
      if (!target) { hooks.showToast(`No player found with username @${clean}.`); return; }
      if (target.id === myUserId()) { hooks.showToast('You are already inside this room!'); return; }
      await sendInviteToUser(target);
    } catch (err) {
      hooks.showToast(err.message || 'Could not send invitation.');
    }
  }

  async function sendInviteToUser(target) {
    if (!currentRoom || !isReady()) return;
    const st = hooks.getState();
    await KD.Cloud.sendInvitation({
      roomId: currentRoom.id,
      roomCode: currentRoom.code,
      fromProfile: st.profile,
      toUserId: target.id
    });
    const ch = KD.Cloud.Realtime.subscribe(`invites-${target.id}`);
    setTimeout(() => {
      ch.sendBroadcast('invite', { roomCode: currentRoom.code, from: st.profile.displayName });
    }, 350);
    hooks.showToast(`Invitation sent to @${target.username}!`);
    refreshInvitations();
  }

  async function respondToInvite(inv, status) {
    try {
      await KD.Cloud.respondInvitation(inv.id, status);
      if (status === 'accepted') {
        await joinRoom(inv.room_code);
      } else {
        hooks.showToast('Invitation declined.');
      }
      refreshInvitations();
    } catch (err) {
      hooks.showToast(err.message || 'Could not update invitation.');
    }
  }

  function getInviteUrl(code) {
    return `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(code)}`;
  }

  function copyInviteLink() {
    if (!currentRoom) return;
    const url = getInviteUrl(currentRoom.code);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => hooks.showToast('Invite link copied!')).catch(() => hooks.showToast(`Code: ${currentRoom.code}`));
    } else hooks.showToast(`Share code: ${currentRoom.code}`);
  }

  function shareInviteLink() {
    if (!currentRoom) return;
    const url = getInviteUrl(currentRoom.code);
    if (navigator.share) {
      navigator.share({ title: 'KeyDrift Private Race', text: `Race me on KeyDrift! Room code: ${currentRoom.code}`, url }).catch(() => {});
    } else copyInviteLink();
  }

  function renderOnlineFriends() {
    const wrap = document.getElementById('mp-online-list');
    const countEl = document.getElementById('mp-online-count');
    if (!wrap) return;
    const uid = myUserId();
    const list = Array.from(onlineUsers.values()).filter((u) => u.userId !== uid);
    if (countEl) countEl.textContent = `${list.length} online`;
    wrap.innerHTML = '';
    if (!list.length) {
      wrap.innerHTML = '<p class="muted-sm">No other signed-in drivers confirmed online right now. Share your room code or invite by @username.</p>';
      return;
    }
    list.forEach((u) => {
      const row = document.createElement('div');
      row.className = 'mp-online-row';
      const info = document.createElement('div');
      const dot = document.createElement('span'); dot.className = 'online-dot';
      const nm = document.createElement('strong'); nm.textContent = u.displayName || u.username;
      const handle = document.createElement('small'); handle.className = 'muted-sm'; handle.textContent = ` @${u.username}`;
      info.appendChild(dot); info.appendChild(nm); info.appendChild(handle);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-secondary';
      btn.textContent = currentRoom ? 'Invite' : 'Need Room';
      btn.disabled = !currentRoom;
      btn.addEventListener('click', () => {
        sendInviteToUser({ id: u.userId, username: u.username }).catch((e) => hooks.showToast(e.message));
      });
      row.appendChild(info);
      row.appendChild(btn);
      wrap.appendChild(row);
    });
  }

  function renderInvitations() {
    const wrap = document.getElementById('mp-invites-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    if (!invitations.length) {
      wrap.innerHTML = '<p class="muted-sm">No invitations yet.</p>';
      return;
    }
    const uid = myUserId();
    invitations.slice(0, 8).forEach((inv) => {
      const expired = new Date(inv.expires_at).getTime() < Date.now() && inv.status === 'pending';
      const stLabel = expired ? 'expired' : inv.status;
      const incoming = inv.to_user_id === uid;

      const card = document.createElement('div');
      card.className = 'mp-invite-card';
      const copy = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = incoming ? `From @${inv.from_username}` : `Sent · Room ${inv.room_code}`;
      const sub = document.createElement('small');
      sub.className = 'muted-sm';
      sub.textContent = `Code: ${inv.room_code} · ${stLabel.toUpperCase()}`;
      copy.appendChild(title); copy.appendChild(sub);
      card.appendChild(copy);

      if (incoming && stLabel === 'pending') {
        const actions = document.createElement('div');
        actions.className = 'mp-invite-actions';
        const acc = document.createElement('button'); acc.type = 'button'; acc.className = 'btn btn-sm btn-primary'; acc.textContent = 'Accept';
        const dec = document.createElement('button'); dec.type = 'button'; dec.className = 'btn btn-sm btn-ghost'; dec.textContent = 'Decline';
        acc.addEventListener('click', () => respondToInvite(inv, 'accepted'));
        dec.addEventListener('click', () => respondToInvite(inv, 'declined'));
        actions.appendChild(acc); actions.appendChild(dec);
        card.appendChild(actions);
      }
      wrap.appendChild(card);
    });
  }

  function renderTrackAndParticipants() {
    const lanes = document.getElementById('mp-live-lanes');
    const soloLanes = document.getElementById('mp-track-lanes-inline');
    if (lanes) KD.RaceEngine.renderMultiLanes(lanes, participants, myUserId());
    if (soloLanes && currentRoom) KD.RaceEngine.renderMultiLanes(soloLanes, participants, myUserId());

    const plist = document.getElementById('mp-participants-list');
    if (plist) {
      plist.innerHTML = '';
      participants.forEach((p) => {
        const row = document.createElement('div');
        row.className = 'mp-part-row';
        const veh = KD.Vehicles.vehicleById(p.vehicle_id || 'mahindra-thar');
        const isHost = currentRoom && p.user_id === currentRoom.host_id;
        const idBox = document.createElement('div'); idBox.className = 'mp-part-id';
        const av = document.createElement('span'); av.className = 'lb-av'; av.textContent = (p.avatar || 'D').slice(0, 2).toUpperCase();
        const meta = document.createElement('div');
        const nm = document.createElement('strong'); nm.textContent = `${p.display_name || p.username}${isHost ? ' (HOST)' : ''}`;
        const sub = document.createElement('small'); sub.className = 'muted-sm'; sub.textContent = `@${p.username} · ${veh.name}`;
        meta.appendChild(nm); meta.appendChild(sub);
        idBox.appendChild(av); idBox.appendChild(meta);
        const badge = document.createElement('span'); badge.className = 'badge';
        badge.textContent = p.finished_at ? `DONE · ${p.net_wpm} WPM` : p.is_ready ? 'READY' : 'WAITING';
        row.appendChild(idBox); row.appendChild(badge);
        plist.appendChild(row);
      });
    }
  }

  function render() {
    const setupEl = document.getElementById('mp-setup-notice');
    const authEl = document.getElementById('mp-auth-notice');
    const hubEl = document.getElementById('mp-hub-panel');
    const roomEl = document.getElementById('mp-room-panel');
    if (!setupEl) return;

    const configured = KD.Cloud.isConfigured();
    const authed = KD.Cloud.isAuthenticated();

    setupEl.hidden = configured;
    authEl.hidden = !configured || authed;
    hubEl.hidden = !configured || !authed || !!currentRoom;
    roomEl.hidden = !configured || !authed || !currentRoom;

    if (!configured || !authed) return;

    if (currentRoom) {
      const codeEl = document.getElementById('mp-room-code');
      const statusEl = document.getElementById('mp-room-status');
      const metaEl = document.getElementById('mp-room-meta');
      const startBtn = document.getElementById('btn-mp-start');
      const readyBtn = document.getElementById('btn-mp-ready');
      const winnerBox = document.getElementById('mp-winner-banner');

      if (codeEl) codeEl.textContent = currentRoom.code;
      if (statusEl) statusEl.textContent = String(currentRoom.status || 'lobby').toUpperCase();
      if (metaEl) metaEl.textContent = `${currentRoom.duration_sec}s · ${currentRoom.difficulty} · ${participants.length} driver${participants.length === 1 ? '' : 's'}`;
      if (startBtn) startBtn.hidden = currentRoom.host_id !== myUserId() || currentRoom.status !== 'lobby';
      if (readyBtn) {
        const me = participants.find((p) => p.user_id === myUserId());
        readyBtn.hidden = currentRoom.status !== 'lobby';
        readyBtn.textContent = me && me.is_ready ? 'Unready' : 'Mark Ready';
      }
      if (winnerBox) {
        if (currentRoom.status === 'finished' && currentRoom.winner_username) {
          winnerBox.hidden = false;
          winnerBox.textContent = '';
          const veh = KD.Vehicles.vehicleById(currentRoom.winner_vehicle || 'mahindra-thar');
          const tag = document.createElement('span'); tag.className = 'champ-crown-tag'; tag.textContent = 'OFFICIAL WINNER';
          const h3 = document.createElement('h3'); h3.textContent = `${currentRoom.winner_display_name || currentRoom.winner_username} (@${currentRoom.winner_username})`;
          const meta = document.createElement('p'); meta.className = 'mono';
          meta.textContent = `${currentRoom.winner_wpm || 0} WPM · ${Number(currentRoom.winner_accuracy || 0).toFixed(1)}% accuracy · ${veh.name}`;
          winnerBox.appendChild(tag); winnerBox.appendChild(h3); winnerBox.appendChild(meta);
        } else {
          winnerBox.hidden = true;
        }
      }
      renderTrackAndParticipants();
    }
    renderOnlineFriends();
    renderInvitations();
  }

  KD.Multiplayer = {
    init,
    connectLobby,
    disconnectAll,
    createPrivateRoom,
    joinRoom,
    toggleReady,
    syncVehicleToRoom,
    hostStartRace,
    broadcastProgress,
    reportFinish,
    leaveCurrentRoom,
    invitePlayerByUsername,
    copyInviteLink,
    shareInviteLink,
    refreshInvitations,
    render,
    isInActiveRace: () => mpRaceActive && !!currentRoom,
    getCurrentRoom: () => currentRoom,
    getParticipants: () => participants
  };
})(window.KeyDrift);
