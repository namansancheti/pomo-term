// synth.ts
import {AudioContext} from 'web-audio-api';

const ctx = new AudioContext();
await ctx.resume();

export const uiSounds = {
	// A quick, short high-frequency triangle wave for navigating lists
	click: () => {
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();

		osc.connect(gain);
		gain.connect(ctx.destination);

		osc.type = 'triangle';
		osc.frequency.setValueAtTime(600, ctx.currentTime);

		// Quick decay envelope to make it punchy
		gain.gain.setValueAtTime(0.3, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

		osc.start();
		osc.stop(ctx.currentTime + 0.05);
	},

	// An upward dual-note arpeggio indicating an action succeeded
	success: () => {
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();

		osc.connect(gain);
		gain.connect(ctx.destination);

		osc.type = 'sine';

		// Pitch steps up rapidly
		osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
		osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5

		gain.gain.setValueAtTime(0.4, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

		osc.start();
		osc.stop(ctx.currentTime + 0.25);
	},

	// A harsh, dropping sawtooth wave indicating an invalid action
	error: () => {
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();

		osc.connect(gain);
		gain.connect(ctx.destination);

		osc.type = 'sawtooth';
		osc.frequency.setValueAtTime(150, ctx.currentTime);
		osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.2);

		gain.gain.setValueAtTime(0.2, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

		osc.start();
		osc.stop(ctx.currentTime + 0.2);
	},
};
