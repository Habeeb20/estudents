import path from 'node:path';
import { createRequire } from 'node:module';
import ApiError from '../utils/ApiError.js';
import { env } from '../config/env.js';
import '../utils/nodeCompat.js';
/**
 * Server-side face detection + recognition (face-api running on tfjs-node).
 * CommonJS packages are loaded with createRequire so both share one TensorFlow instance.
 */
const require = createRequire(import.meta.url);
const tf = require('@tensorflow/tfjs-node');
const faceapi = require('@vladmandic/face-api');

let modelsReady;

export const loadFaceModels = () => {
  modelsReady ??= (async () => {
    const modelDir = path.resolve(path.dirname(require.resolve('@vladmandic/face-api')), '..', 'model');
    await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelDir);
    await faceapi.nets.faceLandmark68Net.loadFromDisk(modelDir);
    await faceapi.nets.faceRecognitionNet.loadFromDisk(modelDir);
  })().catch((err) => {
    modelsReady = undefined;
    throw err;
  });
  return modelsReady;
};

const MIN_FACE_RATIO = 0.18; // face width relative to image width

/**
 * Detects faces in a (normalised JPEG) buffer and returns the descriptor of the single face.
 * Rejects when no face, more than one face, or a face that is too small is found.
 */
export const extractSingleFace = async (buffer, label = 'photo') => {
  await loadFaceModels();
  const tensor = tf.node.decodeImage(buffer, 3);
  try {
    const [, imageWidth] = tensor.shape;
    const detections = await faceapi
      .detectAllFaces(tensor, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.6, maxResults: 5 }))
      .withFaceLandmarks()
      .withFaceDescriptors();

    if (detections.length === 0) {
      throw new ApiError(422, `We couldn't find a clear face in your ${label}. Use good lighting and face the camera.`);
    }
    if (detections.length > 1) {
      throw new ApiError(422, `More than one face was found in your ${label}. Only you should be in the frame.`);
    }
    const [face] = detections;
    if (face.detection.box.width / imageWidth < MIN_FACE_RATIO) {
      throw new ApiError(422, `Your face is too small in the ${label}. Move closer or crop the image.`);
    }
    return { descriptor: Array.from(face.descriptor), score: face.detection.score };
  } finally {
    tensor.dispose();
  }
};

const euclidean = (a, b) => Math.sqrt(a.reduce((sum, value, i) => sum + (value - b[i]) ** 2, 0));

export const compareFaces = (descriptorA, descriptorB) => {
  const distance = euclidean(descriptorA, descriptorB);
  return {
    distance: Number(distance.toFixed(4)),
    similarity: Math.max(0, Math.round((1 - distance) * 100)),
    match: distance <= env.face.matchThreshold,
  };
};
