// Sky, sun, clouds and birds. Four times of day follow the four regions:
// valley morning, coast midday, mesa afternoon, ridge sunset.
import { hash2 } from './random.js';

const SKIES = {
  morning: ['#2f8fe8', '#8fd4ff', '#ffe9bd', '#fff3cf'],
  midday: ['#1f7fe0', '#7cc9ff', '#d8f4ff', '#ffffff'],
  afternoon: ['#3a7bd5', '#9fd0f5', '#ffd9a0', '#ffe9bd'],
  sunset: ['#4a4a8f', '#c86b98', '#ff9e5e', '#ffd97a'],
};
export function drawSky(ctx, w, h, skyName, time, heading) {
  const stops = SKIES[skyName] || SKIES.morning;
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.55, stops[1]);
  grad.addColorStop(1, stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Sun with a warm halo, drifting slowly against heading.
  const sunX = w * 0.78 - Math.sin(heading) * 90;
  const sunY = skyName === 'sunset' ? h * 0.34 : h * 0.16;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,244,190,0.95)');
  halo.addColorStop(0.25, 'rgba(255,214,120,0.45)');
  halo.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = stops[3];
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,181,46,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sunX, sunY, 41, 0, Math.PI * 2); ctx.stroke();
  drawCloudLayer(ctx, w, h, time, heading, skyName);
  drawBirds(ctx, w, h, time);
}
function drawCloudLayer(ctx, w, h, time, heading, skyName) {
  // High cirrus streaks behind the cumulus for sky depth.
  ctx.fillStyle = skyName === 'sunset' ? 'rgba(255,190,170,0.35)' : 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 9; i++) {
    const seed = hash2(i, 131);
    const x = ((time * 2.2 + i * 263) % (w + 560)) - 280 - Math.sin(heading) * 40;
    const y = 24 + seed * h * 0.3;
    ctx.beginPath();
    ctx.ellipse(x, y, 150 + seed * 130, 5 + seed * 5, -0.03, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 20; i++) {
    const seed = hash2(i, 77);
    const drift = (time * (4 + seed * 7) + i * 173) % (w + 420) - 210;
    const x = drift - Math.sin(heading) * 60 * seed;
    const y = 30 + seed * h * 0.24;
    const s = 0.38 + hash2(i, 78) * 0.78;
    const warm = skyName === 'sunset';
    ctx.fillStyle = warm ? 'rgba(255,205,180,0.88)' : 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(x, y, 58 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 34 * s, y + 5 * s, 36 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 38 * s, y + 6 * s, 40 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 4 * s, y - 13 * s, 34 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = warm ? 'rgba(200,107,152,0.35)' : 'rgba(160,205,240,0.45)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12 * s, 52 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawBirds(ctx, w, h, time) {
  ctx.strokeStyle = 'rgba(23,50,74,0.75)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 9; i++) {
    const x = ((time * 26 + i * 149) % (w + 160)) - 80;
    const y = 90 + hash2(i, 41) * 150 + Math.sin(time * 2 + i) * 7;
    const flap = Math.sin(time * 9 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + flap);
    ctx.quadraticCurveTo(x - 3, y - 4, x, y);
    ctx.quadraticCurveTo(x + 3, y - 4, x + 11, y + flap);
    ctx.stroke();
  }
}
