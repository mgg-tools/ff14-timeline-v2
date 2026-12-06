(() => {
  const base = new URL('.', document.currentScript.src);
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  let context;
  let fetched;
  let decoded;
  let index;
  let buffer;
  let nextTime = 0;
  const sources = new Set();

  function fetchAsset(name, type) {
    return fetch(new URL(name, base)).then(response => {
      if (!response.ok) throw new Error('Audio download failed');
      return response[type]();
    });
  }

  function prefetch() {
    if (!AudioContext) return;
    fetched ??= Promise.all([
      fetchAsset('recorded-calls-v1.json', 'json'),
      fetchAsset('recorded-calls-v1.wav', 'arrayBuffer')
    ]).catch(() => { fetched = null; return null; });
  }

  async function unlock() {
    if (!AudioContext) return false;
    try {
      context ??= new AudioContext();
      const resumed = context.state !== 'running' ? context.resume() : Promise.resolve();
      prefetch();
      decoded ??= fetched.then(files => {
        if (!files) throw new Error('Audio not available');
        index = files[0];
        return context.decodeAudioData(files[1].slice(0));
      }).then(result => { buffer = result; }).catch(error => { decoded = null; throw error; });
      let timer;
      try {
        await Promise.race([Promise.all([resumed, decoded]), new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Audio load timeout')), 6500);
        })]);
        return context.state === 'running' && Boolean(buffer);
      } finally { clearTimeout(timer); }
    } catch {
      return false;
    }
  }

  function play(text) {
    if (!buffer || context.state !== 'running' || !Object.prototype.hasOwnProperty.call(index, text)) return false;
    const [offset, duration] = index[text];
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const start = Math.max(context.currentTime, nextTime);
    source.onended = () => { sources.delete(source); source.disconnect(); };
    source.start(start, offset, duration);
    sources.add(source);
    nextTime = start + duration;
    return true;
  }

  function stop() {
    for (const source of sources) source.stop();
    sources.clear();
    nextTime = 0;
  }

  window.recordedAudio = { unlock, play, stop };
  prefetch();
})();
