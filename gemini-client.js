async function postGeminiProxy(payload) {
  let resp;
  try {
    resp = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    throw new Error('Could not reach AI service. Please check your connection and try again.');
  }
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(data.error || 'AI service is temporarily unavailable. Please try again.');
  return data;
}

export async function askSatyexBot(history, message) {
  return postGeminiProxy({ mode: 'chat', history, message });
}

export async function generateReelIdeas(niche, vibe) {
  return postGeminiProxy({ mode: 'reels', niche, vibe });
}

export async function runSiteOrThumbAudit(target, auditType) {
  return postGeminiProxy({ mode: 'audit', target, auditType });
}

export async function generateLogoArtwork({ brandName, tagline, prompt, cleanIconOnly }) {
  return postGeminiProxy({ mode: 'logo', brandName, tagline, prompt, cleanIconOnly });
}

export function composeLogoCanvas(canvas, imageDataUrl, { brandName, tagline, overlayMode }) {
  return new Promise((resolve, reject) => {
    const ctx = canvas.getContext('2d');
    const size = 512;
    canvas.width = size;
    canvas.height = size;

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#101216';
      ctx.fillRect(0, 0, size, size);

      if (overlayMode === 'brand_and_watermark') {
        const iconSize = 336;
        const x = (size - iconSize) / 2;
        const y = 32;
        ctx.save();
        roundRect(ctx, x, y, iconSize, iconSize, 32);
        ctx.clip();
        ctx.drawImage(img, x, y, iconSize, iconSize);
        ctx.restore();

        const grad = ctx.createLinearGradient(0, 310, 0, size);
        grad.addColorStop(0, 'rgba(16, 18, 22, 0)');
        grad.addColorStop(0.55, 'rgba(16, 18, 22, 0.88)');
        grad.addColorStop(1, 'rgba(16, 18, 22, 0.98)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 310, size, size - 310);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#F2F4F7';
        ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
        ctx.fillText((brandName || 'SatyexStudio').trim().slice(0, 26), size / 2, 412);

        const tag = (tagline || '').trim().slice(0, 42);
        if (tag) {
          ctx.fillStyle = '#B8C0CC';
          ctx.font = '600 14px "Inter", sans-serif';
          ctx.fillText(tag.toUpperCase(), size / 2, 442);
        }
      } else {
        ctx.drawImage(img, 0, 0, size, size);
      }

      const wmText = 'SatyexStudio';
      ctx.font = '600 12px "Inter", sans-serif';
      const pillW = ctx.measureText(wmText).width + 28;
      const pillH = 26;
      const pillX = (size - pillW) / 2;
      const pillY = size - 38;

      ctx.save();
      roundRect(ctx, pillX, pillY, pillW, pillH, 13);
      ctx.fillStyle = 'rgba(20, 23, 28, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#E5E9F0';
      ctx.fillText(wmText, size / 2, pillY + pillH / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Could not decode generated logo image.'));
    img.src = imageDataUrl;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
