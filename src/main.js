import './style.css';
import { ChristmasScene } from './scene.js';
import { startHandTracking } from './gestures.js';

const statusEl = document.querySelector('#status');
const dot = document.querySelector('#statusDot');
const button = document.querySelector('#startButton');
const cameraChip = document.querySelector('#cameraChip');
const hint = document.querySelector('#hint');
const toast = document.querySelector('#toast');

const scene = new ChristmasScene(document.querySelector('#scene'));

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1500);
}

scene.onIntroFinished = () => {
  statusEl.textContent = '张开手掌，让圣诞树绽放';
};

button.addEventListener('click', async () => {
  if (button.disabled) return;
  button.disabled = true;
  button.textContent = '正在请求摄像头权限…';
  try {
    await startHandTracking(document.querySelector('#camera'), (gesture) => {
      if (gesture === 'Closed_Fist') {
        scene.setFireworks(true);
        statusEl.textContent = '握拳 · 烟花绽放';
        showToast('Make a wish ✦');
      } else if (gesture === 'Open_Palm') {
        scene.setFireworks(false);
        scene.setTreeVisible(true);
        statusEl.textContent = '张开手掌 · 圣诞树闪耀';
      }
    });
    dot.classList.add('live');
    cameraChip.textContent = 'CAMERA READY';
    statusEl.textContent = '识别已开启 · 张开手掌 / 握拳';
    hint.textContent = '摄像头已开启。将一只手放在镜头前，保持光线充足。';
    button.textContent = '魔法已开启';
    showToast('The magic is yours ✦');
  } catch (error) {
    console.error(error);
    statusEl.textContent = '摄像头启动失败，请检查权限或 HTTPS';
    button.disabled = false;
    button.textContent = '重试开启摄像头';
    showToast(error?.message || '无法启动摄像头');
  }
});

window.addEventListener('pagehide', () => {
  scene.dispose();
});
