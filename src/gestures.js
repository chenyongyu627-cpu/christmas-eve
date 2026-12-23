import { GestureRecognizer, FilesetResolver } from '@mediapipe/tasks-vision';

export async function startHandTracking(video, onGesture) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('当前页面无法调用摄像头，请使用 HTTPS 地址打开。');
  }

  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
  );

  const recognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
      delegate: 'GPU'
    },
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: 0.55,
    minHandPresenceConfidence: 0.55,
    minTrackingConfidence: 0.55
  });

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: 'user' },
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 24, max: 30 }
    }
  });

  video.srcObject = stream;
  await video.play();

  let lastVideoTime = -1;
  let candidate = '';
  let stableFrames = 0;
  let lastSent = '';
  let lastSentAt = 0;
  let stopped = false;

  function loop() {
    if (stopped) return;
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const result = recognizer.recognizeForVideo(video, performance.now());
      const raw = result.gestures?.[0]?.[0]?.categoryName || 'None';
      const current = raw === 'Open_Palm' || raw === 'Closed_Fist' ? raw : '';

      if (current && current === candidate) stableFrames++;
      else { candidate = current; stableFrames = current ? 1 : 0; }

      const now = performance.now();
      if (stableFrames >= 4 && current && (current !== lastSent || now - lastSentAt > 1300)) {
        lastSent = current;
        lastSentAt = now;
        onGesture(current);
      }
      if (!current && stableFrames === 0) {
        // Releasing the hand allows the same gesture to trigger again.
        if (now - lastSentAt > 500) lastSent = '';
      }
    }
    requestAnimationFrame(loop);
  }
  loop();

  return () => {
    stopped = true;
    stream.getTracks().forEach(track => track.stop());
    recognizer.close();
  };
}
