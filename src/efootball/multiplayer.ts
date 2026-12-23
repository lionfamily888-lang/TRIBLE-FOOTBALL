import { MatchPhase } from './types';

export interface NetworkMatchSnapshot {
  bx: number;
  by: number;
  bz: number;
  scoreU: number;
  scoreA: number;
  clockSeconds: number;
  half: 1 | 2;
  phase: MatchPhase;
  bannerTitle: string;
  bannerSubtitle: string;
  pU: number[];
  pA: number[];
}

export interface RoomReadyPayload {
  code: string;
  role: 'host' | 'guest';
  hostTeam: string;
  guestTeam: string;
}

export interface MultiplayerCallbacks {
  onStatus?: (connected: boolean) => void;
  onRoomCreated?: (code: string, waitingQuick: boolean) => void;
  onRoomReady?: (payload: RoomReadyPayload) => void;
  onRemoteInput?: (x: number, y: number, action?: 'pass' | 'through' | 'shoot' | 'blitz' | 'tackle' | 'switch') => void;
  onRemoteState?: (snapshot: NetworkMatchSnapshot) => void;
  onOpponentLeft?: () => void;
  onPing?: (ms: number) => void;
  onError?: (message: string) => void;
}

class TribleMultiplayerClient {
  private ws: WebSocket | null = null;
  private pingTimer: number | null = null;
  private callbacks: MultiplayerCallbacks = {};
  private currentCode = '';
  private currentRole: 'host' | 'guest' | null = null;

  public setCallbacks(cb: MultiplayerCallbacks) {
    this.callbacks = cb;
  }

  public get connected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  public get roomCode(): string {
    return this.currentCode;
  }

  public get role(): 'host' | 'guest' | null {
    return this.currentRole;
  }

  public connect(): Promise<void> {
    if (this.connected) return Promise.resolve();
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return new Promise((resolve, reject) => {
        const ws = this.ws!;
        ws.addEventListener('open', () => resolve(), { once: true });
        ws.addEventListener('error', () => reject(new Error('تعذر الاتصال بالسيرفر')), { once: true });
      });
    }

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${proto}://${window.location.host}/ws`;

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.callbacks.onStatus?.(true);
        this.startPing();
        resolve();
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          const type = String(msg.type || '');
          if (type === 'chat:pong') {
            const sentAt = Number(msg.t);
            if (Number.isFinite(sentAt)) {
              this.callbacks.onPing?.(Math.max(1, Math.round(performance.now() - sentAt)));
            }
          } else if (type === 'room:created') {
            this.currentCode = String(msg.code || '');
            this.currentRole = 'host';
            this.callbacks.onRoomCreated?.(this.currentCode, Boolean(msg.waitingQuick));
          } else if (type === 'room:ready') {
            const payload: RoomReadyPayload = {
              code: String(msg.code || ''),
              role: msg.role === 'guest' ? 'guest' : 'host',
              hostTeam: String(msg.hostTeam || 'Real Madrid'),
              guestTeam: String(msg.guestTeam || 'Barcelona'),
            };
            this.currentCode = payload.code;
            this.currentRole = payload.role;
            this.callbacks.onRoomReady?.(payload);
          } else if (type === 'match:input') {
            this.callbacks.onRemoteInput?.(
              Number(msg.x) || 0,
              Number(msg.y) || 0,
              typeof msg.action === 'string'
                ? (msg.action as 'pass' | 'through' | 'shoot' | 'blitz' | 'tackle' | 'switch')
                : undefined
            );
          } else if (type === 'match:state' && msg.snapshot) {
            this.callbacks.onRemoteState?.(msg.snapshot as NetworkMatchSnapshot);
          } else if (type === 'room:opponent_left') {
            this.callbacks.onOpponentLeft?.();
          } else if (type === 'room:error') {
            this.callbacks.onError?.(String(msg.message || 'خطأ في الغرفة'));
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onclose = () => {
        this.stopPing();
        this.ws = null;
        this.callbacks.onStatus?.(false);
      };

      ws.onerror = () => {
        this.callbacks.onError?.('تعذر الاتصال بخادم اللعب الأونلاين.');
        reject(new Error('WebSocket error'));
      };
    });
  }

  private startPing() {
    this.stopPing();
    this.pingTimer = window.setInterval(() => {
      if (this.connected) {
        this.send({ type: 'chat:ping', t: performance.now() });
      }
    }, 3000);
  }

  private stopPing() {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private send(payload: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public async createRoom(team: string) {
    await this.connect();
    this.send({ type: 'room:create', team });
  }

  public async joinRoom(code: string, team: string) {
    await this.connect();
    this.send({ type: 'room:join', code: code.trim().toUpperCase(), team });
  }

  public async quickMatch(team: string) {
    await this.connect();
    this.send({ type: 'room:quick', team });
  }

  public sendInput(x: number, y: number, action?: 'pass' | 'through' | 'shoot' | 'blitz' | 'tackle' | 'switch') {
    this.send({ type: 'match:input', x, y, action });
  }

  public sendState(snapshot: NetworkMatchSnapshot) {
    this.send({ type: 'match:state', snapshot });
  }

  public leave() {
    if (this.connected) this.send({ type: 'room:leave' });
    this.currentCode = '';
    this.currentRole = null;
  }
}

export const multiplayerClient = new TribleMultiplayerClient();
