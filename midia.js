// Partes comuns às duas pontas do teste. ?demo=1 usa câmera desenhada e apito (testar sem webcam).
async function abrirMidia(camera, mic) {
  if (new URLSearchParams(location.search).has('demo')) {
    const c = Object.assign(document.createElement('canvas'), { width: 360, height: 480 });
    const g = c.getContext('2d');
    let n = 0;
    setInterval(() => { g.fillStyle = '#284a80'; g.fillRect(0, 0, 360, 480); g.fillStyle = '#fff'; g.font = '40px sans-serif'; g.fillText('demo ' + n++, 100, 240); }, 66);
    const a = new AudioContext(), o = a.createOscillator(), d = a.createMediaStreamDestination(), v = a.createGain();
    v.gain.value = 0.1; o.connect(v).connect(d); o.start();
    return new MediaStream([c.captureStream(15).getVideoTracks()[0], d.stream.getAudioTracks()[0]]);
  }
  return navigator.mediaDevices.getUserMedia({
    video: camera ? { deviceId: { exact: camera }, width: { ideal: 1280 } } : { facingMode: 'user', width: { ideal: 1280 } },
    audio: { ...(mic ? { deviceId: { exact: mic } } : {}), echoCancellation: true, noiseSuppression: true },
  });
}

function medir(ctx, fluxo, mostrar) {
  ctx.resume();
  const an = ctx.createAnalyser();
  ctx.createMediaStreamSource(new MediaStream(fluxo.getAudioTracks())).connect(an);
  const buf = new Float32Array(an.fftSize);
  return setInterval(() => {
    an.getFloatTimeDomainData(buf);
    mostrar(Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length));
  }, 100);
}

// Recebe a transmissão `id` num <video>, pedindo de novo até ela chegar.
async function receber(vdo, id, video, avisos) {
  let chegou = false;
  vdo.addEventListener('track', (e) => {
    const t = e.detail.track;
    chegou = true;
    if (!video.srcObject) video.srcObject = new MediaStream();
    video.srcObject.getTracks().filter(x => x.kind === t.kind).forEach(x => video.srcObject.removeTrack(x));
    video.srcObject.addTrack(t);
    video.play().catch(() => avisos.bloqueado?.());
    avisos.chegou?.(t);
  });
  vdo.addEventListener('peerDisconnected', () => { chegou = false; video.srcObject = null; avisos.saiu?.(); });
  await vdo.connect();
  const pedir = () => vdo.view(id, { audio: true, video: true }).catch(() => {});
  pedir();
  setInterval(async () => {
    if (chegou) return;
    try { await vdo.stopViewing(id); } catch {}
    pedir();
  }, 8000);
}
