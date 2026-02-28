import type { NetworkMessage, ConnectionStatus, NetworkConnection } from './connection.js';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

/**
 * Raw WebRTC DataChannel connection.
 * No signaling server — uses manual SDP exchange (copy-paste offer/answer).
 */
export class WebRTCConnection implements NetworkConnection {
  status: ConnectionStatus = 'disconnected';
  ping = 0;

  onMessage: ((msg: NetworkMessage) => void) | null = null;
  onStatusChange: ((status: ConnectionStatus) => void) | null = null;

  private pc: RTCPeerConnection;
  private dc: RTCDataChannel | null = null;
  private pingInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    this.pc.oniceconnectionstatechange = () => {
      const iceState = this.pc.iceConnectionState;
      if (iceState === 'disconnected' || iceState === 'failed' || iceState === 'closed') {
        this.setStatus('disconnected');
        this.stopPing();
      }
    };
  }

  /** Host: create an offer SDP string */
  async createOffer(): Promise<string> {
    this.setStatus('connecting');

    // Create data channel (host-initiated)
    this.dc = this.pc.createDataChannel('game', {
      ordered: true,
      maxRetransmits: 0, // unreliable for low latency
    });
    this.setupDataChannel(this.dc);

    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);

    // Wait for ICE gathering to complete
    await this.waitForICE();

    return btoa(JSON.stringify(this.pc.localDescription));
  }

  /** Guest: accept an offer and produce an answer SDP string */
  async acceptOffer(offerStr: string): Promise<string> {
    this.setStatus('connecting');

    // Listen for host's data channel
    this.pc.ondatachannel = (event) => {
      this.dc = event.channel;
      this.setupDataChannel(this.dc);
    };

    const offer = JSON.parse(atob(offerStr));
    await this.pc.setRemoteDescription(new RTCSessionDescription(offer));

    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);

    await this.waitForICE();

    return btoa(JSON.stringify(this.pc.localDescription));
  }

  /** Host: accept the guest's answer to complete the handshake */
  async acceptAnswer(answerStr: string): Promise<void> {
    const answer = JSON.parse(atob(answerStr));
    await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
  }

  send(msg: NetworkMessage): void {
    if (!this.dc || this.dc.readyState !== 'open') return;
    try {
      this.dc.send(JSON.stringify(msg));
    } catch {
      // Channel may have closed between check and send
    }
  }

  close(): void {
    this.stopPing();
    if (this.dc) {
      this.dc.close();
      this.dc = null;
    }
    this.pc.close();
    this.setStatus('disconnected');
  }

  private setupDataChannel(dc: RTCDataChannel): void {
    dc.onopen = () => {
      this.setStatus('connected');
      this.startPing();
    };

    dc.onclose = () => {
      this.setStatus('disconnected');
      this.stopPing();
    };

    dc.onerror = () => {
      this.setStatus('disconnected');
      this.stopPing();
    };

    dc.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as NetworkMessage;

        // Handle pong internally for latency measurement
        if (msg.type === 'pong') {
          this.ping = Math.round((performance.now() - msg.ts) / 2);
          return;
        }

        // Respond to pings automatically
        if (msg.type === 'ping') {
          this.send({ type: 'pong', ts: msg.ts });
          return;
        }

        if (this.onMessage) this.onMessage(msg);
      } catch {
        // Ignore malformed messages
      }
    };
  }

  private setStatus(status: ConnectionStatus): void {
    if (this.status === status) return;
    this.status = status;
    if (this.onStatusChange) this.onStatusChange(status);
  }

  private startPing(): void {
    this.stopPing();
    this.pingInterval = setInterval(() => {
      this.send({ type: 'ping', ts: performance.now() });
    }, 2000);
  }

  private stopPing(): void {
    if (this.pingInterval !== null) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private waitForICE(): Promise<void> {
    return new Promise((resolve) => {
      if (this.pc.iceGatheringState === 'complete') {
        resolve();
        return;
      }
      const checkState = () => {
        if (this.pc.iceGatheringState === 'complete') {
          this.pc.removeEventListener('icegatheringstatechange', checkState);
          resolve();
        }
      };
      this.pc.addEventListener('icegatheringstatechange', checkState);

      // Timeout after 10s — proceed with whatever candidates we have
      setTimeout(() => {
        this.pc.removeEventListener('icegatheringstatechange', checkState);
        resolve();
      }, 10000);
    });
  }
}
