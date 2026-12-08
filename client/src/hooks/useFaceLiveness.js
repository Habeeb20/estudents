import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

// Keep the CDN version identical to the npm package version in package.json.
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise = null;
const createLandmarker = async (delegate) => {
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: true,
  });
};
const getLandmarker = () => {
  landmarkerPromise ??= createLandmarker('GPU')
    .catch(() => createLandmarker('CPU'))
    .catch((err) => {
      landmarkerPromise = null;
      throw err;
    });
  return landmarkerPromise;
};

const T = {
  blinkOpen: 0.25, // eyes considered open below this
  blinkClosed: 0.55,
  smile: 0.55,
  turn: { right: 0.36, left: 0.64 }, // nose position between the cheeks (0.5 = facing camera)
  frontalYaw: 0.06,
  minFace: 0.28,
  maxFace: 0.78,
  holdFrames: 4,
  captureFrames: 12,
};

const score = (shapes, name) => shapes?.categories?.find((c) => c.categoryName === name)?.score ?? 0;

const readMetrics = (result) => {
  const lm = result.faceLandmarks?.[0];
  if (!lm) return null;
  const shapes = result.faceBlendshapes?.[0];
  const xs = lm.map((p) => p.x);
  const ys = lm.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    blink: (score(shapes, 'eyeBlinkLeft') + score(shapes, 'eyeBlinkRight')) / 2,
    smile: (score(shapes, 'mouthSmileLeft') + score(shapes, 'mouthSmileRight')) / 2,
    // Landmarks 234 / 454 are the cheek edges and 1 is the nose tip; ~0.5 means facing the camera.
    yaw: (lm[1].x - lm[234].x) / (lm[454].x - lm[234].x),
    width: maxX - minX,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
};

export const CHALLENGE_LABELS = {
  blink: 'Blink your eyes',
  smile: 'Give a big smile',
  turn_left: 'Turn your head to your left',
  turn_right: 'Turn your head to your right',
};

const cameraErrorMessage = (err) => {
  if (err?.name === 'NotAllowedError') return 'Camera access was blocked. Allow the camera in your browser settings and try again.';
  if (err?.name === 'NotFoundError') return 'No camera was found on this device.';
  return 'We could not start the camera or load the face model. Check your connection and try again.';
};

/**
 * Runs MediaPipe Face Landmarker on the webcam, walks the user through the server-issued
 * challenges, then captures one neutral front-facing frame and hands it to `onComplete`.
 */
export function useFaceLiveness() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const runRef = useRef(null);

  const [phase, setPhase] = useState('idle'); // idle | loading | running | captured | error
  const [step, setStep] = useState(0);
  const [hint, setHint] = useState('');
  const [error, setError] = useState(null);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (runRef.current) runRef.current.done = true;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(
    async (challenges, onComplete) => {
      stop();
      setError(null);
      setStep(0);
      setPhase('loading');
      setHint('Starting camera…');

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        streamRef.current = stream;
        const video = videoRef.current;
        video.srcObject = stream;
        await video.play();

        setHint('Loading face model…');
        const landmarker = await getLandmarker();

        const run = { step: 0, sawOpen: false, hold: 0, done: false, lastTime: -1, completed: [] };
        runRef.current = run;
        setPhase('running');

        const advance = () => {
          run.completed.push(challenges[run.step]);
          run.step += 1;
          run.hold = 0;
          run.sawOpen = false;
          setStep(run.step);
        };

        const capture = () => {
          run.done = true;
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          canvas.getContext('2d').drawImage(video, 0, 0); // un-mirrored frame
          canvas.toBlob(
            (blob) => {
              stop();
              setPhase('captured');
              onComplete({ blob, completed: run.completed });
            },
            'image/jpeg',
            0.92,
          );
        };

        const evaluate = (m) => {
          const current = challenges[run.step];
          const isTurn = current === 'turn_left' || current === 'turn_right';

          if (!m) {
            run.hold = 0;
            setHint('We can’t see your face. Move into the frame.');
            return;
          }
          if (!isTurn) {
            if (m.width < T.minFace) { run.hold = 0; setHint('Move a little closer'); return; }
            if (m.width > T.maxFace) { run.hold = 0; setHint('Move a little back'); return; }
            if (Math.abs(m.centerX - 0.5) > 0.18 || Math.abs(m.centerY - 0.5) > 0.2) {
              run.hold = 0;
              setHint('Center your face in the oval');
              return;
            }
          }

          if (current) {
            setHint(CHALLENGE_LABELS[current]);
            if (current === 'blink') {
              if (m.blink < T.blinkOpen) run.sawOpen = true;
              if (run.sawOpen && m.blink > T.blinkClosed) advance();
            } else if (current === 'smile') {
              run.hold = m.smile > T.smile ? run.hold + 1 : 0;
              if (run.hold >= T.holdFrames) advance();
            } else if (current === 'turn_right') {
              run.hold = m.yaw < T.turn.right ? run.hold + 1 : 0;
              if (run.hold >= T.holdFrames) advance();
            } else if (current === 'turn_left') {
              run.hold = m.yaw > T.turn.left ? run.hold + 1 : 0;
              if (run.hold >= T.holdFrames) advance();
            }
            return;
          }

          // Final step: a calm, front-facing frame that becomes the ID card photo.
          const frontal = Math.abs(m.yaw - 0.5) < T.frontalYaw && m.blink < 0.3 && m.smile < 0.35;
          run.hold = frontal ? run.hold + 1 : 0;
          setHint(frontal ? 'Hold still…' : 'Look straight at the camera with a neutral face');
          if (run.hold >= T.captureFrames) capture();
        };

        const tick = () => {
          if (run.done) return;
          if (video.readyState >= 2 && video.currentTime !== run.lastTime) {
            run.lastTime = video.currentTime;
            evaluate(readMetrics(landmarker.detectForVideo(video, performance.now())));
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch (err) {
        stop();
        setError(cameraErrorMessage(err));
        setPhase('error');
      }
    },
    [stop],
  );

  const reset = useCallback(() => {
    stop();
    setPhase('idle');
    setStep(0);
    setHint('');
    setError(null);
  }, [stop]);

  return { videoRef, canvasRef, phase, step, hint, error, start, reset };
}
