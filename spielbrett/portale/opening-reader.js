export function openingReader(host, labels = {
  play: 'Read opening aloud', stop: 'Stop reading', failed: 'The local voice could not read this opening.'
}) {
  const synth = window.speechSynthesis;
  const play = host.querySelector('button');
  const volume = host.querySelector('input');
  const status = host.querySelector('[role="status"]');
  let text = '';
  let active = null;
  let language = 'en';

  // An unspecified voice may send text to a remote service.
  function localVoice() {
    return synth?.getVoices().find(voice => voice.localService === true && voice.lang.toLowerCase().split(/[-_]/)[0] === language);
  }

  function stop() {
    if (!active) return;
    active = null;
    synth.cancel();
    play.textContent = labels.play;
    volume.disabled = false;
  }

  function refresh() {
    host.hidden = !(text && window.SpeechSynthesisUtterance && localVoice());
    if (host.hidden) stop();
  }

  play.onclick = () => {
    if (active) return stop();
    const voice = localVoice();
    if (!voice || !text) return refresh();
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.volume = volume.valueAsNumber;
    line.onend = line.onerror = event => {
      if (active !== line) return;
      active = null;
      play.textContent = labels.play;
      volume.disabled = false;
      if (event.type === 'error') status.textContent = labels.failed;
    };
    status.textContent = '';
    active = line;
    play.textContent = labels.stop;
    volume.disabled = true;
    synth.speak(line);
  };
  synth?.addEventListener('voiceschanged', refresh);
  window.addEventListener('pagehide', stop);
  return {
    stop,
    dispose() {
      stop();
      synth?.removeEventListener('voiceschanged', refresh);
      window.removeEventListener('pagehide', stop);
    },
    setOpening(next, nextLanguage = 'en') {
      if (text !== next || language !== nextLanguage) {
        stop();
        status.textContent = '';
        text = next;
        language = nextLanguage;
      }
      refresh();
    }
  };
}
