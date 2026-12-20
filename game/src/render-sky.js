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
  if (skyName === 'sunset') drawAurora(ctx, w, h, time);
  drawCloudLayer(ctx, w, h, time, heading, skyName);
  drawBalloons(ctx, w, h, time, skyName);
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

// Aurora ribbons over the snowcrown ridge: three translucent sine
// curtains with vertical ray streaks, the Aurora Approach namesake.
function drawAurora(ctx, w, h, time) {
  const ribbons = [
    { y: 0.24, amp: 22, colour: 'rgba(46,230,168,0.52)', phase: 0 },
    { y: 0.3, amp: 28, colour: 'rgba(64,200,255,0.4)', phase: 2.1 },
    { y: 0.2, amp: 16, colour: 'rgba(180,120,255,0.34)', phase: 4.2 },
  ];
  for (const r of ribbons) {
    ctx.fillStyle = r.colour;
    ctx.beginPath();
    for (let x = -20; x <= w + 20; x += 24) {
      const y = h * r.y + Math.sin(x * 0.006 + time * 0.35 + r.phase) * r.amp
        + Math.sin(x * 0.017 - time * 0.22 + r.phase) * r.amp * 0.4;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = w + 20; x >= -20; x -= 24) {
      const y = h * r.y + 54 + Math.sin(x * 0.006 + time * 0.35 + r.phase) * r.amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(216,255,242,0.3)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * w + Math.sin(time * 0.4 + i) * 9;
    const y = h * 0.24 + Math.sin(x * 0.006 + time * 0.35) * 22;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 7, y + 52);
    ctx.stroke();
  }
}
// Striped mail balloons drifting the valley: character in the sky and a
// scale cue the flat clouds never give. Sunset gets the dawn patrol.
function drawBalloons(ctx, w, h, time, skyName) {
  const fleet = [
    { seed: 0.311, y: 0.3, s: 0.85, colours: ['#d93a2b', '#fff3dd', '#ffb52e'] },
    { seed: 0.665, y: 0.33, s: 0.62, colours: ['#1d4e89', '#fff3dd', '#2ee6a8'] },
    { seed: 0.13, y: 0.42, s: 0.5, colours: ['#7b4ba8', '#ffd97a', '#ff5d47'] },
  ];
  for (const b of fleet) {
    const x = ((b.seed * (w + 360) + time * 7) % (w + 360)) - 180;
    const y = h * b.y + Math.sin(time * 0.6 + b.seed * 20) * 9;
    const r = 30 * b.s;
    ctx.save();
    ctx.translate(x, y);
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = b.colours[Math.abs(i) % b.colours.length];
      ctx.beginPath();
      ctx.ellipse(i * r * 0.34, 0, r * 0.36, r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.42, r * 0.3, r * 0.42, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,50,74,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, r * 0.78); ctx.lineTo(-r * 0.2, r * 1.34);
    ctx.moveTo(r * 0.42, r * 0.78); ctx.lineTo(r * 0.2, r * 1.34);
    ctx.stroke();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-r * 0.24, r * 1.32, r * 0.48, r * 0.36);
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(-r * 0.24, r * 1.32, r * 0.48, r * 0.1);
    ctx.restore();
    void skyName;
  }
}
