// Goertzel power at one frequency, with a Hann window to limit bleed from
// neighboring pitches. All windows have the same gain, which cancels below.
function power(samples, start, window, coefficient) {
  let prev = 0, older = 0;
  for (let i = 0; i < window.length; i++) {
    const next = (samples[start + i] ?? 0) * window[i] + coefficient * prev - older;
    older = prev;
    prev = next;
  }
  return prev * prev + older * older - coefficient * prev * older;
}

const frequency = note => 440 * 2 ** ((note.pitch - 69) / 12);

export function noteDynamics(events, samples, sampleRate) {
  const size = Math.round(0.08 * sampleRate);
  const window = Float64Array.from({ length: size }, (_, i) => Math.sin(Math.PI * i / size) ** 2);
  const levels = events.flatMap(({ notes, time }) => notes.map(note => {
    const start = Math.round((note.start ?? time) * sampleRate);
    let energy = 0;
    for (let harmonic = 1; harmonic <= 4; harmonic++) {
      const hz = frequency(note) * harmonic;
      if (hz >= sampleRate / 2) break;
      // Don't credit another string's fundamental to a lower note's overtone.
      if (harmonic > 1 && notes.some(other => other !== note && Math.abs(frequency(other) - hz) < 20)) continue;
      const coefficient = 2 * Math.cos(2 * Math.PI * hz / sampleRate);
      const attack = power(samples, start, window, coefficient);
      const before = power(samples, start - size, window, coefficient);
      // Discount sustain, retaining some energy for repeated or slightly early plucks.
      energy += Math.max(attack - before, attack * 0.15) / harmonic;
    }
    return energy;
  }));

  // A loud outlier shouldn't flatten the rest of the song. Map the 36 dB
  // below the 98th percentile of audible attacks onto the glow range.
  const audible = levels.filter(level => level > 0).sort((a, b) => a - b);
  const reference = audible[Math.floor(0.98 * audible.length)] || 1;
  return levels.map(level => Math.max(0, Math.min(100,
    Math.round(100 * (1 + 10 * Math.log10(level / reference) / 36)))));
}
