export type NotificationSoundType = 'message' | 'friend_request' | 'call' | 'friend_accepted' | 'default';

export class NotificationSoundService {
  private audioContext: AudioContext | null = null;
  private isMuted = false;

  constructor() {
    try {
      const audioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new audioContextClass();
    } catch (error) {
      console.warn('AudioContext not supported');
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  private createChime(frequencies: number[], duration: number = 0.3) {
    if (!this.audioContext || this.isMuted) return;

    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.audioContext.destination);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.frequency.setValueAtTime(frequencies[0], now);

    for (let i = 1; i < frequencies.length; i++) {
      const time = now + (duration / frequencies.length) * i;
      osc.frequency.setValueAtTime(frequencies[i], time);
    }

    osc.start(now);
    osc.stop(now + duration);
  }

  playMessage() {
    if (!this.audioContext || this.isMuted) return;
    this.createChime([659.25, 783.99], 0.2);
  }

  playFriendRequest() {
    if (!this.audioContext || this.isMuted) return;
    this.createChime([523.25, 659.25, 783.99], 0.35);
  }

  playCall() {
    if (!this.audioContext || this.isMuted) return;
    const now = this.audioContext.currentTime;

    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        this.createChime([880, 1046.5], 0.1);
      }, i * 150);
    }
  }

  playFriendAccepted() {
    if (!this.audioContext || this.isMuted) return;
    this.createChime([523.25, 659.25, 783.99, 1046.5], 0.4);
  }

  playDefault() {
    if (!this.audioContext || this.isMuted) return;
    this.createChime([523.25, 659.25], 0.25);
  }

  play(type: NotificationSoundType = 'default') {
    switch (type) {
      case 'message':
        this.playMessage();
        break;
      case 'friend_request':
        this.playFriendRequest();
        break;
      case 'call':
        this.playCall();
        break;
      case 'friend_accepted':
        this.playFriendAccepted();
        break;
      default:
        this.playDefault();
        break;
    }
  }
}

export const notificationSoundService = new NotificationSoundService();
