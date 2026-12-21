// ================= 월드 오브젝트 · 가구 · 건물 (2D / 2.5D) =================
function drawObstacle(o, cut, k) {
  const T = P3.T;
  let Hh = o.height;
  if (cut) Hh = Math.min(Hh, o.type === 'furn' ? Hh : 46);
  const tall = Hh * T > 30;
  if (tall) {
    const a = o.shape === 'rect' ? occAlpha(k, o.x, o.x + o.w, o.y - Hh * T, o.y + o.h) : occAlpha(k, o.x - o.r, o.x + o.r, o.y - o.r - Hh * T, o.y + o.r);
    ctx.globalAlpha = a;
  }
  switch (o.type) {
    case 'window': drawWindowObs(o, Hh, cut); break;
    case 'rail': drawRailObs(o, Hh); break;
    case 'wall': {
      const col = o.color;
      if (o.style === 'fence') {
        if (T > 1e-3) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.45; side(o.x, o.y, o.w, o.h, Hh, '#7b8794'); ctx.globalAlpha = a0; ctx.strokeStyle = '#454c55'; ctx.lineWidth = 3; const hz = o.w > o.h; for (let p = 0; p <= (hz ? o.w : o.h); p += 40) { const px = hz ? o.x + p : o.x + o.w / 2, py = (hz ? o.y + o.h / 2 : o.y + p); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - Hh * T); ctx.stroke(); } }
        ctx.save(); lift(Hh); ctx.fillStyle = '#58616b'; ctx.fillRect(o.x, o.y + o.h * 0.3, o.w, Math.max(3, o.h * 0.4)); if (o.w <= o.h) ctx.fillRect(o.x + o.w * 0.3, o.y, Math.max(3, o.w * 0.4), o.h);
        ctx.fillStyle = '#9aa3ad'; const hz = o.w > o.h; for (let p = 0; p <= (hz ? o.w : o.h); p += 40) { circle(ctx, hz ? o.x + p : o.x + o.w / 2, hz ? o.y + o.h / 2 : o.y + p, 4); ctx.fill(); } ctx.restore();
        break;
      }
      if (o.style === 'sandbag') {
        const hz = o.w > o.h, L = hz ? o.w : o.h, Wd = hz ? o.h : o.w, fh = Hh * T;
        if (T > 1e-3 && fh > 1) {
          // 2.5D 전면: 2단 엇갈린 마대 자루 + 틈새 그림자 + 접지선
          side(o.x, o.y, o.w, o.h, Hh, '#6d5e3c');
          const rows = fh > 9 ? 2 : 1, rh = fh / rows;
          const bw = hz ? clamp(L / Math.max(2, Math.round(L / 24)), 14, 28) : o.w;
          for (let r = 0; r < rows; r++) {
            const sy = o.y + o.h - fh + r * rh;
            if (hz) {
              const off = (r % 2) ? bw * 0.45 : 0;
              for (let p = -off; p < o.w; p += bw) {
                const bx = Math.max(o.x, o.x + p), bx2 = Math.min(o.x + o.w, o.x + p + bw - 0.6), bwid = bx2 - bx;
                if (bwid < 2) continue;
                ctx.fillStyle = (r + Math.floor((p + 99) / bw)) % 2 ? '#8b7950' : '#7b6a45';
                rrect(ctx, bx + 0.4, sy + 0.5, Math.max(1, bwid - 0.8), Math.max(1, rh - 1), Math.min(3, rh * 0.45)); ctx.fill();
                ctx.fillStyle = 'rgba(255,240,195,0.14)'; ctx.fillRect(bx + 1.5, sy + 1, Math.max(0, bwid - 3), Math.max(1, rh * 0.26));
                ctx.strokeStyle = 'rgba(28,20,10,0.45)'; ctx.lineWidth = 1; ctx.stroke();
              }
            } else {
              ctx.fillStyle = r % 2 ? '#7b6a45' : '#8b7950';
              rrect(ctx, o.x + 0.5, sy + 0.5, Math.max(1, o.w - 1), Math.max(1, rh - 1), Math.min(3, rh * 0.45)); ctx.fill();
              ctx.strokeStyle = 'rgba(28,20,10,0.45)'; ctx.lineWidth = 1; ctx.stroke();
            }
          }
          ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.fillRect(o.x, o.y + o.h - 2, o.w, 2);
        }
        ctx.save(); lift(Hh);
        const step = clamp(L / Math.max(2, Math.round(L / 22)), 14, 24);
        for (let idx = 0, p = 0; p < L - 1; p += step, idx++) {
          const seg = Math.min(step + 1, L - p);
          const bx = hz ? o.x + p : o.x, by = hz ? o.y : o.y + p, bw = hz ? seg : o.w, bh = hz ? o.h : seg;
          const colA = T < 0.08 ? '#a49264' : '#c0ad7c', colB = T < 0.08 ? '#938257' : '#ae9b6d';
          ctx.fillStyle = idx % 2 ? colA : colB;
          rrect(ctx, bx, by, Math.max(2, bw), Math.max(2, bh), Math.min(6, Math.min(bw, bh) * 0.42)); ctx.fill();
          // 중앙 결속 주름선 + 상단 볼록 하이라이트
          ctx.fillStyle = 'rgba(255,244,205,0.22)';
          if (hz) ctx.fillRect(bx + 3, by + 2, Math.max(0, bw - 6), Math.max(1.5, bh * 0.25));
          else ctx.fillRect(bx + 2, by + 3, Math.max(1.5, bw * 0.25), Math.max(0, bh - 6));
          ctx.strokeStyle = 'rgba(55,40,18,0.42)'; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.strokeStyle = 'rgba(48,34,14,0.38)'; ctx.lineWidth = 1;
          ctx.beginPath();
          if (hz) { ctx.moveTo(bx + bw * 0.22, by + bh * 0.52); ctx.lineTo(bx + bw * 0.78, by + bh * 0.52); }
          else { ctx.moveTo(bx + bw * 0.52, by + bh * 0.22); ctx.lineTo(bx + bw * 0.52, by + bh * 0.78); }
          ctx.stroke();
        }
        if (T < 0.08) {
          ctx.strokeStyle = 'rgba(255,225,150,0.34)'; ctx.lineWidth = 1.1; ctx.setLineDash([4, 4]); ctx.beginPath();
          if (hz) { ctx.moveTo(o.x + 4, o.y + Wd / 2); ctx.lineTo(o.x + o.w - 4, o.y + Wd / 2); }
          else { ctx.moveTo(o.x + Wd / 2, o.y + 4); ctx.lineTo(o.x + Wd / 2, o.y + o.h - 4); }
          ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.restore(); break;
      }
      side(o.x, o.y, o.w, o.h, Hh, shadeHex(col, -38));
      if (T > 1e-3 && !cut && o.style === 'mwall' && Hh * T > 10) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let p = o.x; p < o.x + o.w; p += 60) ctx.fillRect(p, o.y + o.h - Hh * T, 2, Hh * T); }
      ctx.save(); lift(Hh);
      ctx.fillStyle = col; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      if (o.w > o.h) ctx.fillRect(o.x, o.y, o.w, Math.max(2, o.h * 0.3)); else ctx.fillRect(o.x, o.y, Math.max(2, o.w * 0.3), o.h);
      ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
      if (o.metal && !cut) { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.strokeRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6); }
      ctx.restore();
      break;
    }
    case 'crate': {
      const fh = Hh * T, mil = !!o.mil;
      side(o.x, o.y, o.w, o.h, Hh, mil ? '#333d27' : '#66401e');
      if (T > 1e-3 && fh > 2) {
        const sy = o.y + o.h - fh;
        // 오목한 전면 패널 · 대각 버팀목 · 수평 판자 이음새 · 모서리 철제 브래킷
        ctx.fillStyle = mil ? '#28301e' : '#533317';
        if (o.w > 12 && fh > 8) ctx.fillRect(o.x + 4, sy + 3, o.w - 8, fh - 6);
        ctx.strokeStyle = 'rgba(0,0,0,0.26)'; ctx.lineWidth = 1.2;
        const rows = Math.max(2, Math.round(fh / 8));
        for (let r = 1; r < rows; r++) { const py = sy + fh * r / rows; ctx.beginPath(); ctx.moveTo(o.x + 4, py); ctx.lineTo(o.x + o.w - 4, py); ctx.stroke(); }
        if (fh > 10 && o.w > 16) {
          ctx.strokeStyle = mil ? '#3d492f' : '#734b25'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(o.x + 5, sy + fh - 3); ctx.lineTo(o.x + o.w - 5, sy + 3); ctx.stroke();
        }
        // 테두리 프레임 + 철제 모서리/군용 걸쇠
        ctx.strokeStyle = mil ? '#455235' : '#85572c'; ctx.lineWidth = 2.2;
        ctx.strokeRect(o.x + 1.5, sy + 1.5, Math.max(1, o.w - 3), Math.max(1, fh - 3));
        ctx.fillStyle = mil ? '#d8b44c' : '#32373d';
        if (mil && o.w > 22) { ctx.fillRect(o.x + o.w * 0.28, sy + 2, 3, fh - 4); ctx.fillRect(o.x + o.w * 0.72 - 3, sy + 2, 3, fh - 4); }
        else { ctx.fillRect(o.x, sy, 5, 4); ctx.fillRect(o.x + o.w - 5, sy, 5, 4); ctx.fillRect(o.x, sy + fh - 4, 5, 4); ctx.fillRect(o.x + o.w - 5, sy + fh - 4, 5, 4); }
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(o.x, o.y + o.h - 2, o.w, 2);
      }
      ctx.save(); lift(Hh);
      ctx.drawImage(mil ? ASSETS.crateMil : ASSETS.crate, o.x, o.y, o.w, o.h);
      ctx.fillStyle = 'rgba(255,245,215,0.14)'; ctx.fillRect(o.x + 2, o.y + 1.5, Math.max(0, o.w - 4), 2.5);
      ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = 1.6; ctx.strokeRect(o.x + 0.8, o.y + 0.8, Math.max(1, o.w - 1.6), Math.max(1, o.h - 1.6));
      if (o.hp < o.maxHp) {
        const kk = 1 - o.hp / o.maxHp;
        ctx.strokeStyle = `rgba(35,18,5,${0.35 + kk * 0.5})`; ctx.lineWidth = 1.8; ctx.beginPath();
        ctx.moveTo(o.x + o.w * 0.22, o.y + o.h * 0.18); ctx.lineTo(o.x + o.w * 0.45, o.y + o.h * 0.48); ctx.lineTo(o.x + o.w * 0.34, o.y + o.h * 0.76);
        if (kk > 0.45) { ctx.moveTo(o.x + o.w * 0.78, o.y + o.h * 0.22); ctx.lineTo(o.x + o.w * 0.62, o.y + o.h * 0.52); ctx.lineTo(o.x + o.w * 0.82, o.y + o.h * 0.82); }
        ctx.stroke();
      }
      hitFlash(o); ctx.restore();
      break;
    }
    case 'potato': drawPotato(o); break;
    case 'barrel': {
      const fh = Hh * T, r = o.r;
      cyl(o.x, o.y, r, Hh, '#84241b');
      if (T > 1e-3 && fh > 2) {
        const topY = o.y - fh;
        // 원통 입체 음영(좌측 하이라이트 + 우측 음영) + 노란 위험 띠 + 양각 굴림 리브 2줄
        ctx.fillStyle = 'rgba(255,195,165,0.22)'; ctx.fillRect(o.x - r * 0.55, topY, Math.max(2, r * 0.34), fh);
        ctx.fillStyle = 'rgba(18,4,4,0.34)'; ctx.fillRect(o.x + r * 0.32, topY, Math.max(2, r * 0.68), fh);
        ctx.fillStyle = '#d69e26'; ctx.fillRect(o.x - r, o.y - fh * 0.58, r * 2, Math.max(2, fh * 0.16));
        ctx.fillStyle = 'rgba(25,10,10,0.45)'; ctx.fillRect(o.x + r * 0.32, o.y - fh * 0.58, r * 0.68, Math.max(2, fh * 0.16));
        for (const f of [0.32, 0.72]) {
          ctx.fillStyle = '#4f1410'; ctx.fillRect(o.x - r - 0.5, o.y - fh * f, r * 2 + 1, 3.2);
          ctx.fillStyle = 'rgba(255,215,195,0.24)'; ctx.fillRect(o.x - r, o.y - fh * f, r * 1.1, 1.2);
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(o.x - r, topY); ctx.lineTo(o.x - r, o.y); ctx.moveTo(o.x + r, topY); ctx.lineTo(o.x + r, o.y); ctx.stroke();
      }
      ctx.save(); lift(Hh);
      ctx.drawImage(ASSETS.barrel, o.x - 22, o.y - 22, 44, 44);
      ctx.strokeStyle = '#4e1510'; ctx.lineWidth = 2.2; circle(ctx, o.x, o.y, Math.max(2, r - 1)); ctx.stroke();
      ctx.fillStyle = '#d0d7de'; circle(ctx, o.x + r * 0.36, o.y - r * 0.32, Math.max(1.8, r * 0.14)); ctx.fill();
      circle(ctx, o.x - r * 0.36, o.y + r * 0.28, Math.max(1.4, r * 0.1)); ctx.fill();
      if (o.hp < o.maxHp && Math.sin(game.time * 20) > 0) { ctx.fillStyle = 'rgba(255,200,80,0.28)'; circle(ctx, o.x, o.y, r); ctx.fill(); }
      ctx.restore(); break;
    }
    case 'rock': {
      const base = 138 + o.shade, tint = o.tint;
      const rgb = tint === 'sand' ? [190, 150, 105] : tint === 'snow' ? [196, 206, 216] : tint === 'obsidian' ? [70 + o.shade * 0.3, 62, 78] : [base, base + 2, base + 5];
      const top = Hh * 0.75;
      if (T > 1e-3 && o.verts && o.verts.length >= 6) {
        const fh = top * T, vs = o.verts;
        // 접지 암석 단차 + 다각형 각진 절벽 면(방향별 명암)
        ctx.fillStyle = `rgb(${rgb[0] * 0.42 | 0},${rgb[1] * 0.42 | 0},${rgb[2] * 0.42 | 0})`;
        rockPath(o); ctx.fill();
        for (let i = 0; i < vs.length; i += 2) {
          const ni = (i + 2) % vs.length;
          const x0 = o.x + vs[i], y0 = o.y + vs[i + 1], x1 = o.x + vs[ni], y1 = o.y + vs[ni + 1];
          if ((y0 + y1) * 0.5 < o.y - o.r * 0.3) continue;
          const dx = x1 - x0, shad = dx > 0 ? 0.52 : (vs[i] < 0 ? 0.7 : 0.6);
          ctx.fillStyle = `rgb(${Math.round(rgb[0] * shad)},${Math.round(rgb[1] * shad)},${Math.round(rgb[2] * shad)})`;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - fh); ctx.lineTo(x0, y0 - fh); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1; ctx.stroke();
        }
      } else if (T > 1e-3) {
        for (let z = 0; z < top; z += top / 3) { ctx.save(); lift(z); ctx.fillStyle = `rgb(${rgb[0] * 0.55 | 0},${rgb[1] * 0.55 | 0},${rgb[2] * 0.55 | 0})`; rockPath(o); ctx.fill(); ctx.restore(); }
      }
      ctx.save(); lift(top);
      const g = ctx.createRadialGradient(o.x - o.r * 0.35, o.y - o.r * 0.4, Math.max(1, o.r * 0.1), o.x, o.y, Math.max(2, o.r * 1.15));
      g.addColorStop(0, `rgb(${Math.min(255, rgb[0] + 38)},${Math.min(255, rgb[1] + 40)},${Math.min(255, rgb[2] + 42)})`);
      g.addColorStop(1, `rgb(${Math.max(0, rgb[0] - 42)},${Math.max(0, rgb[1] - 40)},${Math.max(0, rgb[2] - 36)})`);
      ctx.fillStyle = g; rockPath(o); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 2; ctx.stroke();
      // 암석 상단 능선 하이라이트 & 광물 반점
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.ellipse(o.x - o.r * 0.18, o.y - o.r * 0.22, Math.max(2, o.r * 0.46), Math.max(2, o.r * 0.28), -0.4, 0, TAU); ctx.fill();
      if (tint === 'snow') { ctx.fillStyle = 'rgba(250,253,255,0.88)'; ctx.beginPath(); ctx.ellipse(o.x - o.r * 0.15, o.y - o.r * 0.2, Math.max(2, o.r * 0.6), Math.max(2, o.r * 0.45), 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(o.x - o.r * 0.35, o.y + o.r * 0.05); ctx.lineTo(o.x + o.r * 0.1, o.y - o.r * 0.15); ctx.lineTo(o.x + o.r * 0.38, o.y + o.r * 0.18); ctx.stroke();
      ctx.restore(); break;
    }
    case 'tree': {
      const tr = o.r, palm = o.kind === 'palm', pine = o.kind === 'pine' || o.kind === 'snowpine';
      const trunkH = o.kind === 'oak' ? 66 : 78;
      // 뻗은 뿌리 버팀목 & 접지 음영
      ctx.fillStyle = 'rgba(22,14,8,0.42)'; circle(ctx, o.x + 2, o.y + 3, tr * 1.15); ctx.fill();
      ctx.fillStyle = '#402a17';
      for (let i = 0; i < 4; i++) {
        const ra = o.rot + i * Math.PI * 0.5 + 0.35;
        ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + Math.cos(ra - 0.26) * tr * 0.72, o.y + Math.sin(ra - 0.26) * tr * 0.72);
        ctx.lineTo(o.x + Math.cos(ra) * tr * 1.28, o.y + Math.sin(ra) * tr * 1.28);
        ctx.lineTo(o.x + Math.cos(ra + 0.26) * tr * 0.72, o.y + Math.sin(ra + 0.26) * tr * 0.72); ctx.closePath(); ctx.fill();
      }
      if (T > 1e-3) {
        const bR = tr * 0.94, tR = tr * (palm ? 0.56 : 0.64), fh = trunkH * T, topY = o.y - fh;
        // 아래에서 위로 좁아지는 2.5D 원추형 줄기 + 좌/우 명암 + 수피 결/마디
        ctx.fillStyle = palm ? '#6b5336' : pine ? '#442b1a' : '#4e341f';
        ctx.beginPath();
        ctx.moveTo(o.x - bR, o.y); ctx.lineTo(o.x + bR, o.y); ctx.lineTo(o.x + tR, topY); ctx.lineTo(o.x - tR, topY);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = palm ? 'rgba(210,180,125,0.22)' : 'rgba(145,105,65,0.34)';
        ctx.beginPath(); ctx.moveTo(o.x - bR, o.y); ctx.lineTo(o.x - bR * 0.15, o.y); ctx.lineTo(o.x - tR * 0.15, topY); ctx.lineTo(o.x - tR, topY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(18,10,4,0.36)';
        ctx.beginPath(); ctx.moveTo(o.x + bR * 0.32, o.y); ctx.lineTo(o.x + bR, o.y); ctx.lineTo(o.x + tR, topY); ctx.lineTo(o.x + tR * 0.32, topY); ctx.closePath(); ctx.fill();
        if (palm) {
          ctx.strokeStyle = 'rgba(35,22,12,0.45)'; ctx.lineWidth = 1.4;
          for (let q = 1; q < 6; q++) { const yy = o.y - fh * q / 6, rr = lerp(bR, tR, q / 6); ctx.beginPath(); ctx.moveTo(o.x - rr, yy); ctx.lineTo(o.x + rr, yy + 2); ctx.stroke(); }
        } else {
          ctx.strokeStyle = 'rgba(28,16,8,0.42)'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(o.x - bR * 0.25, o.y - 2); ctx.lineTo(o.x - tR * 0.2, topY + 4);
          ctx.moveTo(o.x + bR * 0.18, o.y - fh * 0.2); ctx.lineTo(o.x + tR * 0.14, topY + 2); ctx.stroke();
          if (o.kind === 'oak' && fh > 20) {
            ctx.strokeStyle = '#472f1b'; ctx.lineWidth = Math.max(3, tR * 0.45);
            ctx.beginPath(); ctx.moveTo(o.x, topY + fh * 0.22); ctx.lineTo(o.x - tr * 1.2, topY - 4);
            ctx.moveTo(o.x, topY + fh * 0.28); ctx.lineTo(o.x + tr * 1.15, topY - 2); ctx.stroke();
          }
        }
        ctx.strokeStyle = '#2d1c0e'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(o.x - bR, o.y); ctx.lineTo(o.x - tR, topY); ctx.moveTo(o.x + bR, o.y); ctx.lineTo(o.x + tR, topY); ctx.stroke();
      } else {
        ctx.fillStyle = '#5c3f24'; circle(ctx, o.x, o.y, tr); ctx.fill();
        ctx.fillStyle = '#7b5532'; circle(ctx, o.x, o.y, tr * 0.68); ctx.fill();
        ctx.strokeStyle = '#382412'; ctx.lineWidth = 2; circle(ctx, o.x, o.y, tr); ctx.stroke();
      }
      break;
    }
    case 'car': {
      side(o.x, o.y, o.w, o.h, Hh, shadeHex(o.color, -55));
      ctx.save(); lift(Hh); ctx.translate(o.x + o.w / 2, o.y + o.h / 2); if (!o.horiz) ctx.rotate(Math.PI / 2);
      drawCarTop(o.color, 84, 40, false);
      if (o.burnt) { ctx.fillStyle = 'rgba(10,8,6,0.55)'; ctx.fillRect(-42, -20, 84, 40); ctx.fillStyle = 'rgba(255,120,40,0.25)'; circle(ctx, -10, 4, 6); ctx.fill(); }
      ctx.restore(); ctx.save(); lift(Hh); hitFlash(o); ctx.restore(); break;
    }
    case 'lamp': {
      cyl(o.x, o.y, 4, Hh, '#3c4249');
      ctx.fillStyle = '#4a5058'; circle(ctx, o.x, o.y, 6); ctx.fill();
      ctx.save(); lift(Hh); ctx.fillStyle = '#2f343a'; circle(ctx, o.x, o.y, 9); ctx.fill(); ctx.fillStyle = o.hp < o.maxHp * 0.4 && Math.sin(game.time * 23 + o.id) > 0.3 ? '#8a8060' : '#fff4c2'; circle(ctx, o.x, o.y, 5); ctx.fill(); hitFlash(o); ctx.restore();
      break;
    }
    case 'console': drawSiloConsole(o, Hh); break;
    case 'uplink': drawUplinkConsole(o, Hh); break;
    case 'silo': {
      cyl(o.x, o.y, o.r, Hh, '#8d959d');
      if (T > 1e-3) { ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2; for (let q = -o.r + 12; q < o.r; q += 16) { ctx.beginPath(); ctx.moveTo(o.x + q, o.y); ctx.lineTo(o.x + q, o.y - Hh * T); ctx.stroke(); } }
      ctx.save(); lift(Hh);
      const g = ctx.createRadialGradient(o.x - o.r * 0.3, o.y - o.r * 0.3, 4, o.x, o.y, o.r); g.addColorStop(0, '#eef2f5'); g.addColorStop(1, '#8f989f');
      ctx.fillStyle = g; circle(ctx, o.x, o.y, o.r); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#6d757c'; circle(ctx, o.x, o.y, 8); ctx.fill(); ctx.restore(); break;
    }
    case 'hay': {
      const fh = Hh * T, r = o.r;
      cyl(o.x, o.y, r, Hh, '#9c782a');
      if (T > 1e-3 && fh > 2) {
        const topY = o.y - fh;
        // 짚단 측면 곡면 음영 + 결 방향 지푸라기 줄 + 묶음 끈 2줄
        ctx.fillStyle = 'rgba(255,235,160,0.18)'; ctx.fillRect(o.x - r * 0.55, topY, Math.max(2, r * 0.4), fh);
        ctx.fillStyle = 'rgba(65,42,10,0.28)'; ctx.fillRect(o.x + r * 0.28, topY, Math.max(2, r * 0.72), fh);
        ctx.strokeStyle = 'rgba(110,76,20,0.5)'; ctx.lineWidth = 1.4;
        for (let k = -r + 5; k < r - 4; k += 6) { ctx.beginPath(); ctx.moveTo(o.x + k, topY + 2); ctx.lineTo(o.x + k - 2, o.y - 2); ctx.stroke(); }
        ctx.fillStyle = '#5c3c16';
        ctx.fillRect(o.x - r, o.y - fh * 0.34, r * 2, 2.4); ctx.fillRect(o.x - r, o.y - fh * 0.68, r * 2, 2.4);
      }
      ctx.save(); lift(Hh);
      ctx.fillStyle = '#dfc060'; circle(ctx, o.x, o.y, r); ctx.fill();
      ctx.fillStyle = 'rgba(255,244,185,0.26)'; ctx.beginPath(); ctx.arc(o.x - r * 0.16, o.y - r * 0.16, Math.max(2, r * 0.58), 0, TAU); ctx.fill();
      // 동심 짚 나선 + 외곽 테두리 + 결속 노끈 2줄
      ctx.strokeStyle = 'rgba(136,96,28,0.55)'; ctx.lineWidth = 1.8; ctx.beginPath();
      for (let a = 0; a < TAU * 3; a += 0.3) { const rr = a / (TAU * 3) * r * 0.88; ctx.lineTo(o.x + Math.cos(a + o.rot) * rr, o.y + Math.sin(a + o.rot) * rr); }
      ctx.stroke();
      ctx.strokeStyle = '#6b471b'; ctx.lineWidth = 2;
      const ca = Math.cos(o.rot), sa = Math.sin(o.rot);
      for (const sgn of [-1, 1]) {
        const ox = -sa * r * 0.38 * sgn, oy = ca * r * 0.38 * sgn, len = r * 0.9;
        ctx.beginPath(); ctx.moveTo(o.x + ox - ca * len, o.y + oy - sa * len); ctx.lineTo(o.x + ox + ca * len, o.y + oy + sa * len); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(85,58,16,0.55)'; ctx.lineWidth = 1.6; circle(ctx, o.x, o.y, r); ctx.stroke();
      hitFlash(o); ctx.restore(); break;
    }
    case 'cactus': {
      const c = Math.cos(o.rot), s = Math.sin(o.rot);
      for (const sd of [-1, 1]) { const ax = o.x + c * o.r * 1.3 * sd, ay = o.y + s * o.r * 1.3 * sd; cyl(ax, ay, 5, 36, '#2f6a2a'); ctx.save(); lift(36); ctx.fillStyle = '#4f9a3f'; circle(ctx, ax, ay, 6); ctx.fill(); ctx.restore(); }
      cyl(o.x, o.y, o.r, Hh, '#2f6a2a');
      ctx.save(); lift(Hh); ctx.fillStyle = '#4f9a3f'; circle(ctx, o.x, o.y, o.r); ctx.fill(); ctx.strokeStyle = '#2a5a24'; ctx.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + Math.cos(a) * o.r, o.y + Math.sin(a) * o.r); ctx.stroke(); }
      ctx.fillStyle = '#ff7eb3'; circle(ctx, o.x, o.y, 3); ctx.fill();
      if (T < 1e-3) for (const sd of [-1, 1]) { ctx.fillStyle = '#4f9a3f'; circle(ctx, o.x + c * o.r * 1.3 * sd, o.y + s * o.r * 1.3 * sd, 6); ctx.fill(); }
      hitFlash(o); ctx.restore(); break;
    }
    case 'snowman': {
      const r = o.r, parts = [[0, r], [r * 1.25, r * 0.72], [r * 2.15, r * 0.5]];
      for (const [z, rr] of parts) { ctx.save(); lift(z); ctx.fillStyle = '#f4f8fc'; circle(ctx, o.x, o.y, rr); ctx.fill(); ctx.strokeStyle = 'rgba(120,140,170,0.6)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); }
      ctx.save(); lift(r * 2.15); ctx.fillStyle = '#222'; circle(ctx, o.x - 3, o.y - 3, 1.6); ctx.fill(); circle(ctx, o.x + 3, o.y - 3, 1.6); ctx.fill();
      ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.moveTo(o.x - 2, o.y); ctx.lineTo(o.x + 2, o.y); ctx.lineTo(o.x + Math.cos(o.rot) * 12, o.y + 2 + Math.sin(o.rot) * 6); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.fillRect(o.x - r * 0.55, o.y + r * 0.35, r * 1.1, 4); hitFlash(o); ctx.restore(); break;
    }
    case 'dumpster': {
      const fh = Hh * T, sy = o.y + o.h - fh;
      side(o.x, o.y, o.w, o.h, Hh, shadeHex(o.color, -44));
      if (T > 1e-3 && fh > 2) {
        // 주름 강판 세로 리브 + 포크리프트 측면 포켓 + 상단 테두리 립
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        for (let p = o.x + 10; p < o.x + o.w - 6; p += 12) ctx.fillRect(p, sy + 5, 4, Math.max(0, fh - 8));
        ctx.fillStyle = shadeHex(o.color, 10); ctx.fillRect(o.x - 1, sy, o.w + 2, Math.min(5, fh * 0.25));
        ctx.fillStyle = '#22262b'; ctx.fillRect(o.x + 3, o.y + o.h - fh * 0.55, 7, 5); ctx.fillRect(o.x + o.w - 10, o.y + o.h - fh * 0.55, 7, 5);
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(o.x, o.y + o.h - 2, o.w, 2);
      }
      ctx.save(); lift(Hh);
      ctx.fillStyle = o.color; ctx.fillRect(o.x, o.y, o.w, o.h);
      // 2분할 검은 플라스틱 덮개 + 리브
      const hz = o.w >= o.h, pad = 4;
      ctx.fillStyle = '#2b3036';
      ctx.fillRect(o.x + pad, o.y + pad, Math.max(2, o.w - pad * 2), Math.max(2, o.h - pad * 2));
      ctx.fillStyle = '#1d2126';
      if (hz) {
        ctx.fillRect(o.x + o.w / 2 - 1.5, o.y + pad, 3, Math.max(2, o.h - pad * 2));
        for (let p = o.x + pad + 6; p < o.x + o.w - pad - 4; p += 10) ctx.fillRect(p, o.y + pad + 3, 3, Math.max(1, o.h - pad * 2 - 6));
      } else {
        ctx.fillRect(o.x + pad, o.y + o.h / 2 - 1.5, Math.max(2, o.w - pad * 2), 3);
        for (let p = o.y + pad + 6; p < o.y + o.h - pad - 4; p += 10) ctx.fillRect(o.x + pad + 3, p, Math.max(1, o.w - pad * 2 - 6), 3);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.48)'; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
      ctx.restore(); break;
    }
    case 'pump': {
      const fh = Hh * T, sy = o.y + o.h - fh;
      side(o.x, o.y, o.w, o.h, Hh, '#91271e');
      if (T > 1e-3 && fh > 4) {
        // 상단 은색 계기판 하우징 · 디지털 액정 · 측면 주유 호스 · 하단 주석 받침대
        ctx.fillStyle = '#cfd6dc'; ctx.fillRect(o.x + 2, sy + 2, Math.max(2, o.w - 4), fh * 0.56);
        ctx.fillStyle = '#182229'; ctx.fillRect(o.x + 5, sy + 5, Math.max(2, o.w - 10), Math.max(3, fh * 0.28));
        ctx.fillStyle = '#5bd68f'; ctx.fillRect(o.x + 7, sy + 7, Math.max(2, (o.w - 14) * 0.6), Math.max(1.5, fh * 0.08));
        ctx.fillStyle = '#7b2018'; ctx.fillRect(o.x, o.y + o.h - 4, o.w, 4);
        ctx.strokeStyle = '#1a1d21'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(o.x + o.w - 1, sy + fh * 0.32); ctx.quadraticCurveTo(o.x + o.w + 6, sy + fh * 0.6, o.x + o.w - 2, o.y + o.h - 5); ctx.stroke();
      }
      ctx.save(); lift(Hh);
      ctx.fillStyle = '#c0392b'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#dfe5ea'; ctx.fillRect(o.x + 4, o.y + 4, Math.max(2, o.w - 8), Math.max(4, o.h * 0.45));
      ctx.fillStyle = '#1f262c'; ctx.fillRect(o.x + 7, o.y + 7, Math.max(2, o.w - 14), Math.max(3, o.h * 0.25));
      ctx.fillStyle = '#222'; circle(ctx, o.x + o.w / 2, o.y + o.h - 8, 4.5); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.6; ctx.strokeRect(o.x + 0.8, o.y + 0.8, o.w - 1.6, o.h - 1.6);
      if (o.hp < o.maxHp && Math.sin(game.time * 18) > 0) { ctx.fillStyle = 'rgba(255,200,80,0.3)'; ctx.fillRect(o.x, o.y, o.w, o.h); }
      hitFlash(o); ctx.restore(); break;
    }
    case 'logs': {
      const hz = o.horiz !== undefined ? o.horiz : o.w >= o.h, fh = Hh * T, sy = o.y + o.h - fh;
      if (T > 1e-3 && fh > 2) {
        if (hz) {
          // 가로 통나무 더미 2.5D: 아래/위 적재 통나무 원통 + 껍질 결 + 철제 결속 띠 2개
          side(o.x, o.y, o.w, o.h, Hh, '#4a3019');
          const rows = 2, rh = fh / rows;
          for (let r = 0; r < rows; r++) {
            const ry = sy + r * rh;
            ctx.fillStyle = r % 2 ? '#593b20' : '#684626';
            rrect(ctx, o.x, ry + 0.4, o.w, Math.max(1.5, rh - 0.8), Math.min(3, rh * 0.4)); ctx.fill();
            ctx.fillStyle = 'rgba(235,195,140,0.12)'; ctx.fillRect(o.x + 3, ry + 1, Math.max(0, o.w - 6), Math.max(1, rh * 0.25));
            ctx.fillStyle = 'rgba(20,10,4,0.34)'; ctx.fillRect(o.x, ry + rh - 1.5, o.w, 1.5);
          }
          ctx.fillStyle = '#25292e';
          ctx.fillRect(o.x + o.w * 0.2, sy, 3.5, fh); ctx.fillRect(o.x + o.w * 0.8 - 3.5, sy, 3.5, fh);
        } else {
          // 세로 통나무 더미 2.5D: 앞면에 둥근 원목 단면 나이테가 직접 보임
          side(o.x, o.y, o.w, o.h, Hh, '#4a3019');
          const cols = Math.max(2, Math.round(o.w / 14)), r = Math.min(o.w / (cols * 2), fh * 0.34);
          for (const rowY of [o.y + o.h - r - 1, Math.max(sy + r + 1, o.y + o.h - r * 2.5)]) {
            const shift = rowY < o.y + o.h - r * 1.5 ? r * 0.5 : 0;
            for (let c = 0; c < cols; c++) {
              const cx = o.x + r + c * (o.w - r * 2) / Math.max(1, cols - 1) - (shift && c === cols - 1 ? r * 0.5 : 0) + (shift && c === 0 ? r * 0.5 : 0);
              ctx.fillStyle = '#4e331b'; circle(ctx, cx, rowY, r); ctx.fill();
              ctx.fillStyle = '#d3ac72'; circle(ctx, cx, rowY, Math.max(1, r * 0.78)); ctx.fill();
              ctx.strokeStyle = 'rgba(110,68,28,0.45)'; ctx.lineWidth = 1; circle(ctx, cx, rowY, Math.max(0.8, r * 0.44)); ctx.stroke();
              ctx.fillStyle = '#8b5b2f'; circle(ctx, cx, rowY, Math.max(0.8, r * 0.16)); ctx.fill();
            }
          }
        }
      }
      ctx.save(); lift(Hh);
      const cnt = 3, wid = hz ? o.h : o.w, step = wid / cnt;
      for (let q = 0; q < cnt; q++) {
        ctx.fillStyle = q === 1 ? '#7f5832' : '#6c4928';
        if (hz) {
          rrect(ctx, o.x, o.y + q * step + 0.5, o.w, Math.max(2, step - 1), Math.min(4, step * 0.35)); ctx.fill();
          ctx.fillStyle = 'rgba(235,195,145,0.16)'; ctx.fillRect(o.x + 4, o.y + q * step + 1.5, Math.max(0, o.w - 8), Math.max(1, step * 0.28));
        } else {
          rrect(ctx, o.x + q * step + 0.5, o.y, Math.max(2, step - 1), o.h, Math.min(4, step * 0.35)); ctx.fill();
          ctx.fillStyle = 'rgba(235,195,145,0.16)'; ctx.fillRect(o.x + q * step + 1.5, o.y + 4, Math.max(1, step * 0.28), Math.max(0, o.h - 8));
        }
      }
      // 원목 양끝 나이테 절단면 + 철제 결속 띠
      const er = Math.max(2, step * 0.42);
      for (let q = 0; q < cnt; q++) {
        const cOff = step * 0.5 + q * step;
        for (const end of [0, 1]) {
          const ex = hz ? (end ? o.x + o.w - 3.5 : o.x + 3.5) : o.x + cOff;
          const ey = hz ? o.y + cOff : (end ? o.y + o.h - 3.5 : o.y + 3.5);
          ctx.fillStyle = '#d8b47c'; circle(ctx, ex, ey, er); ctx.fill();
          ctx.strokeStyle = 'rgba(110,68,28,0.48)'; ctx.lineWidth = 1; circle(ctx, ex, ey, er * 0.55); ctx.stroke();
          ctx.fillStyle = '#8b5b2f'; circle(ctx, ex, ey, Math.max(0.8, er * 0.22)); ctx.fill();
        }
      }
      ctx.fillStyle = '#25292e';
      if (hz) { ctx.fillRect(o.x + o.w * 0.2, o.y, 3.5, o.h); ctx.fillRect(o.x + o.w * 0.8 - 3.5, o.y, 3.5, o.h); }
      else { ctx.fillRect(o.x, o.y + o.h * 0.2, o.w, 3.5); ctx.fillRect(o.x, o.y + o.h * 0.8 - 3.5, o.w, 3.5); }
      ctx.strokeStyle = 'rgba(28,16,6,0.45)'; ctx.lineWidth = 1.4; ctx.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);
      hitFlash(o); ctx.restore(); break;
    }
    case 'cblock': {
      const hz = o.horiz !== undefined ? o.horiz : o.w >= o.h, fh = Hh * T, sy = o.y + o.h - fh;
      side(o.x, o.y, o.w, o.h, Hh, shadeHex(o.color, -46));
      if (T > 1e-3 && fh > 2) {
        // 콘크리트 방호벽: 하단 경사 받침대(뉴저지 배리어), 이음새, 반사 띠
        ctx.fillStyle = shadeHex(o.color, -62); ctx.fillRect(o.x - 1, o.y + o.h - Math.max(3, fh * 0.28), o.w + 2, Math.max(3, fh * 0.28));
        ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let p = o.x + 12; p < o.x + o.w - 6; p += 18) ctx.fillRect(p, sy + 2, 2, Math.max(0, fh - 4));
        ctx.fillStyle = 'rgba(241,196,15,0.72)';
        ctx.fillRect(o.x + 4, sy + fh * 0.35, 6, 3);
        if (o.w > 24) ctx.fillRect(o.x + o.w - 10, sy + fh * 0.35, 6, 3);
      }
      ctx.save(); lift(Hh); ctx.fillStyle = o.color; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      if (hz) ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, Math.max(2, o.h * 0.25));
      else ctx.fillRect(o.x + 2, o.y + 2, Math.max(2, o.w * 0.25), o.h - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      if (hz) for (let p = o.x + 14; p < o.x + o.w - 6; p += 20) ctx.fillRect(p, o.y + 3, 2, o.h - 6);
      else for (let p = o.y + 14; p < o.y + o.h - 6; p += 20) ctx.fillRect(o.x + 3, p, o.w - 6, 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
      ctx.restore(); break;
    }
    case 'furn': drawFurn(o, Hh); break;
    case 'barricade': {
      const fh = Hh * T, sy = o.y + o.h - fh;
      side(o.x, o.y, o.w, o.h, Hh, '#515962');
      if (T > 1e-3 && fh > 2) {
        ctx.save(); ctx.beginPath(); ctx.rect(o.x, sy, o.w, fh); ctx.clip();
        // 경고 사선 띠 + 좌우 강철 다리 지주 + 상단 립
        ctx.fillStyle = '#333940'; ctx.fillRect(o.x, sy + fh * 0.68, o.w, fh * 0.32);
        ctx.fillStyle = '#e5b817';
        for (let p = o.x - 40; p < o.x + o.w + 40; p += 20) {
          ctx.beginPath(); ctx.moveTo(p, sy + fh * 0.68); ctx.lineTo(p + 9, sy + fh * 0.68); ctx.lineTo(p + 15, sy); ctx.lineTo(p + 6, sy); ctx.fill();
        }
        ctx.fillStyle = '#252a30'; ctx.fillRect(o.x + 2, sy + 2, 4, fh - 2); ctx.fillRect(o.x + o.w - 6, sy + 2, 4, fh - 2);
        ctx.restore();
      }
      ctx.save(); lift(Hh); ctx.fillStyle = '#9aa3ad'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#f1c40f';
      if (o.w > o.h) for (let p = o.x + 4; p < o.x + o.w - 6; p += 16) ctx.fillRect(p, o.y + 3, 8, Math.max(2, o.h - 6));
      else for (let p = o.y + 4; p < o.y + o.h - 6; p += 16) ctx.fillRect(o.x + 3, p, Math.max(2, o.w - 6), 8);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(o.x + 2, o.y + 1, Math.max(0, o.w - 4), 2);
      ctx.strokeStyle = '#363c44'; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
      if (o.hp < o.maxHp * 0.5) { ctx.strokeStyle = 'rgba(30,30,30,0.6)'; ctx.beginPath(); ctx.moveTo(o.x + o.w * 0.3, o.y); ctx.lineTo(o.x + o.w * 0.5, o.y + o.h); ctx.stroke(); }
      if (o.expire - game.time < 5 && Math.sin(game.time * 14) > 0) { ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(o.x, o.y, o.w, o.h); }
      hitFlash(o); ctx.restore(); break;
    }
    case 'leg': {
      if (o.shape === 'circle') { cyl(o.x, o.y, o.r, Hh, '#4a3a2a'); ctx.fillStyle = '#5c4a36'; circle(ctx, o.x, o.y, o.r); ctx.fill(); }
      else { side(o.x, o.y, o.w, o.h, Hh, '#b38f00'); if (T > 1e-3) { ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; for (let z = 0; z < Hh; z += 30) { ctx.beginPath(); ctx.moveTo(o.x, o.y + o.h - z * T); ctx.lineTo(o.x + o.w, o.y + o.h - (z + 30) * T); ctx.stroke(); } } ctx.save(); lift(Hh); ctx.fillStyle = '#e6b800'; ctx.fillRect(o.x, o.y, o.w, o.h); ctx.restore(); }
      break;
    }
    case 'fountain': {
      cyl(o.x, o.y, o.r, Hh, '#8d9094');
      ctx.save(); lift(Hh); ctx.fillStyle = '#b3b7bd'; circle(ctx, o.x, o.y, o.r); ctx.fill(); ctx.fillStyle = '#4f97c8'; circle(ctx, o.x, o.y, o.r - 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; const kk = (game.time * 0.6) % 1; circle(ctx, o.x, o.y, (o.r - 10) * kk); ctx.stroke();
      ctx.fillStyle = '#d9dde2'; circle(ctx, o.x, o.y, 8); ctx.fill(); ctx.restore(); break;
    }
    case 'airdrop': {
      side(o.x, o.y, o.w, o.h, 58, '#173c66');
      ctx.save(); lift(58); drawAirdropBox(o.x + 32, o.y + 32, 1, false); ctx.restore(); break;
    }
  }
  ctx.globalAlpha = 1;
}
function rockPath(o) {
  ctx.beginPath();
  for (let i = 0; i < o.verts.length; i += 2) { const x = o.x + o.verts[i], y = o.y + o.verts[i + 1]; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.closePath();
}
function hitFlash(o) {
  if (o.hitT > 0) { o.hitT -= 0.016; ctx.fillStyle = 'rgba(255,240,210,0.28)'; if (o.shape === 'rect') ctx.fillRect(o.x, o.y, o.w, o.h); else { circle(ctx, o.x, o.y, o.r); ctx.fill(); } }
}
const SHELF_COLS = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#e67e22'];
function drawFurn(o, Hh) {
  const k = o.kind, T = P3.T, fh = Hh * T, sy = o.y + o.h - fh;
  const col = { counter: '#8a6a4a', fridge: '#e3e8ec', shelf: '#9a7b55', locker: '#56657a', hay: '#d9b552', core: '#6f7c88', stove: '#3a3d42', cooler: '#d9e6ee', bench: '#7d8790' }[k] || '#888';
  side(o.x, o.y, o.w, o.h, Hh, shadeHex(col, -40));
  if (T > 1e-3 && fh > 2) {
    if (k === 'fridge' || k === 'locker' || k === 'cooler') {
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4;
      for (let p = o.x + 16; p < o.x + o.w; p += 18) { ctx.beginPath(); ctx.moveTo(p, o.y + o.h); ctx.lineTo(p, sy); ctx.stroke(); }
      if (k === 'locker' && fh > 8) { ctx.fillStyle = 'rgba(0,0,0,0.26)'; for (let p = o.x + 5; p < o.x + o.w - 8; p += 18) ctx.fillRect(p, sy + 3, 8, 2); }
      if (k === 'fridge' && fh > 10) { ctx.fillStyle = '#aeb6be'; ctx.fillRect(o.x + 3, sy + fh * 0.45, Math.max(0, o.w - 6), 1.5); }
    } else if (k === 'counter' && fh > 4) {
      ctx.fillStyle = '#c4bdb0'; ctx.fillRect(o.x - 1, sy, o.w + 2, Math.min(4, fh * 0.25));
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2;
      for (let p = o.x + 18; p < o.x + o.w - 6; p += 20) { ctx.beginPath(); ctx.moveTo(p, sy + 4); ctx.lineTo(p, o.y + o.h - 2); ctx.stroke(); }
    } else if (k === 'hay') {
      ctx.fillStyle = '#5c3c16'; ctx.fillRect(o.x, sy + fh * 0.35, o.w, 2); ctx.fillRect(o.x, sy + fh * 0.68, o.w, 2);
      ctx.strokeStyle = 'rgba(120,82,20,0.4)'; ctx.lineWidth = 1.2;
      for (let p = o.x + 5; p < o.x + o.w - 3; p += 7) { ctx.beginPath(); ctx.moveTo(p, sy + 1); ctx.lineTo(p - 2, o.y + o.h - 1); ctx.stroke(); }
    } else if (k === 'bench' && fh > 3) {
      ctx.fillStyle = '#383e45'; ctx.fillRect(o.x + 3, sy + 2, 4, fh - 2); ctx.fillRect(o.x + o.w - 7, sy + 2, 4, fh - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(o.x, sy, o.w, 2.2);
    } else if (k === 'shelf' && fh > 6) {
      ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(o.x + 2, sy + fh * 0.48, Math.max(0, o.w - 4), 2.5);
    }
  }
  ctx.save(); lift(Hh);
  ctx.fillStyle = col; ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.36)'; ctx.lineWidth = 1.8; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
  const hz = o.w >= o.h;
  if (k === 'counter') { ctx.fillStyle = '#c9c3b6'; ctx.fillRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6); ctx.fillStyle = '#9aa3ad'; ctx.fillRect(o.x + o.w * 0.6, o.y + 5, Math.min(22, o.w * 0.2), Math.min(16, o.h - 10)); }
  else if (k === 'shelf' || k === 'cooler') { for (let p = 4; p < (hz ? o.w : o.h) - 6; p += 12) { ctx.fillStyle = SHELF_COLS[(o.id + p / 12 | 0) % 5]; hz ? ctx.fillRect(o.x + p, o.y + 4, 8, o.h - 8) : ctx.fillRect(o.x + 4, o.y + p, o.w - 8, 8); } }
  else if (k === 'locker') { ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let p = 0; p < (hz ? o.w : o.h); p += 20) hz ? ctx.fillRect(o.x + p, o.y, 2, o.h) : ctx.fillRect(o.x, o.y + p, o.w, 2); }
  else if (k === 'core') { ctx.fillStyle = '#56606b'; ctx.fillRect(o.x + 10, o.y + 10, o.w - 20, o.h - 20); ctx.fillStyle = '#e8e8e8'; ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EV', o.x + o.w / 2, o.y + o.h / 2); }
  else if (k === 'stove') { ctx.fillStyle = '#1a1b1e'; for (const [a, b] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) { circle(ctx, o.x + o.w * a, o.y + o.h * b, 5); ctx.fill(); } }
  else if (k === 'hay') {
    ctx.strokeStyle = 'rgba(140,100,30,0.55)'; ctx.lineWidth = 1.4;
    for (let p = 6; p < o.w; p += 8) { ctx.beginPath(); ctx.moveTo(o.x + p, o.y + 2); ctx.lineTo(o.x + p - 3, o.y + o.h - 2); ctx.stroke(); }
    ctx.fillStyle = '#6b471b';
    if (hz) { ctx.fillRect(o.x, o.y + o.h * 0.28, o.w, 2); ctx.fillRect(o.x, o.y + o.h * 0.72, o.w, 2); }
    else { ctx.fillRect(o.x + o.w * 0.28, o.y, 2, o.h); ctx.fillRect(o.x + o.w * 0.72, o.y, 2, o.h); }
  }
  else if (k === 'bench') {
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    if (hz) { for (let p = o.y + 5; p < o.y + o.h - 3; p += 5) ctx.fillRect(o.x + 2, p, o.w - 4, 1.4); }
    else { for (let p = o.x + 5; p < o.x + o.w - 3; p += 5) ctx.fillRect(p, o.y + 2, 1.4, o.h - 4); }
  }
  else if (k === 'fridge') { ctx.fillStyle = '#c3cbd2'; ctx.fillRect(o.x + 3, o.y + o.h * 0.55, o.w - 6, 2); }
  hitFlash(o); ctx.restore();
}
function drawAirdropBox(x, y, sc, open) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.fillStyle = '#1f4f86'; rrect(ctx, -32, -32, 64, 64, 4); ctx.fill();
  ctx.fillStyle = open ? '#16365c' : '#2e6db4'; ctx.fillRect(-26, -26, 52, 52);
  ctx.fillStyle = '#ffcf3f';
  for (let i = -32; i < 32; i += 12) { ctx.save(); ctx.beginPath(); ctx.rect(-32, -32, 64, 6); ctx.rect(-32, 26, 64, 6); ctx.clip(); ctx.beginPath(); ctx.moveTo(i, -32); ctx.lineTo(i + 6, -32); ctx.lineTo(i + 12 + 6, 32); ctx.lineTo(i + 12, 32); ctx.fill(); ctx.restore(); }
  if (!open) {
    ctx.fillStyle = '#fff'; ctx.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5, a2 = a + TAU / 10; ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); ctx.lineTo(Math.cos(a2) * 5.5, Math.sin(a2) * 5.5); }
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; rrect(ctx, -32, -32, 64, 64, 4); ctx.stroke();
  ctx.restore();
}
// ---------- 건물 (외관 상자 + 지붕 + 출입구 표시) ----------
function drawBuildingBox(b, k) {
  const T = P3.T, Hh = b.height, fy = b.y + b.h;
  const a = b.roofAlpha * occAlpha(k, b.x, b.x + b.w, b.y - Hh * T, fy);
  if (a < 0.01) return;
  ctx.globalAlpha = a;
  if (T > 1e-3) {
    const top = fy - Hh * T, fh = Hh * T;
    ctx.fillStyle = shadeHex(b.wallColor, -12); ctx.fillRect(b.x, top, b.w, fh);
    const gr = ctx.createLinearGradient(0, top, 0, fy); gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = gr; ctx.fillRect(b.x, top, b.w, fh);
    const metal = b.type === 'warehouse' || b.type === 'hangar' || b.type === 'container';
    const southDoors = b.doors.filter(d => d.ny > 0.5);
    const isDoor = x => southDoors.some(d => Math.abs(d.x - x) < 46);
    if (metal) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let p = b.x + 6; p < b.x + b.w; p += 12) ctx.fillRect(p, top, 4, fh); }
    else if (b.type === 'barn' || b.type === 'cabin' || b.type === 'shed') { ctx.fillStyle = 'rgba(0,0,0,0.14)'; for (let z = 12; z < Hh; z += 14) ctx.fillRect(b.x, fy - z * T, b.w, 1.5); }
    if (b.glass) {
      const floors = Math.max(2, Math.round(Hh / 48));
      for (let f = 0; f < floors; f++) { const z0 = f * Hh / floors + 6, z1 = (f + 1) * Hh / floors - 4; ctx.fillStyle = f % 2 ? 'rgba(120,175,210,0.85)' : 'rgba(140,195,225,0.85)'; ctx.fillRect(b.x + 6, fy - z1 * T, b.w - 12, (z1 - z0) * T); }
      ctx.fillStyle = 'rgba(40,50,60,0.6)'; for (let p = b.x + 6; p < b.x + b.w - 6; p += 40) ctx.fillRect(p, top, 2, fh);
    } else if (!metal && b.type !== 'bunker') {
      const floors = Math.max(1, Math.round(Hh / 64)), wz = Math.min(26, Hh / floors * 0.42);
      for (let f = 0; f < floors; f++) {
        const zc = (f + 0.55) * Hh / floors;
        for (let x = b.x + 34; x < b.x + b.w - 40; x += 62) {
          if (f === 0 && isDoor(x + 15)) continue;
          ctx.fillStyle = '#2b3138'; ctx.fillRect(x - 3, fy - (zc + wz / 2) * T - 2, 36, wz * T + 4);
          const lit = vhash(x | 0, f, b.seed * 1e5 | 0) > 0.75;
          ctx.fillStyle = lit ? '#ffe9a8' : '#8fb6d1'; ctx.fillRect(x, fy - (zc + wz / 2) * T, 30, wz * T);
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, fy - (zc + wz / 2) * T, 30, Math.max(1, wz * T * 0.2));
        }
      }
    }
    const acc0 = b.region && (b.region.biome === 'city' || b.region.biome === 'port') ? '#e74c3c' : b.region && b.region.biome === 'military' ? '#f1c40f' : '#f5f0e6';
    for (const d of southDoors) {
      const dw = b.type === 'hangar' ? 220 : b.type === 'warehouse' ? 90 : 62, dh = Math.min(Hh - 6, b.type === 'hangar' ? 110 : 64);
      ctx.fillStyle = '#16181b'; ctx.fillRect(d.x - dw / 2, fy - dh * T, dw, dh * T);
      ctx.fillStyle = 'rgba(255,220,150,0.18)'; ctx.fillRect(d.x - dw / 2, fy - dh * T * 0.35, dw, dh * T * 0.35);
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 3; ctx.strokeRect(d.x - dw / 2, fy - dh * T, dw, dh * T);
      // 문 위 차양: 벽에서 앞으로 튀어나온 판 (윗면 + 앞 모서리)
      const az = Math.min(Hh - 2, dh + 8), ad = 20 * P3.cyk, aw = Math.max(76, dw + 14);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(d.x - aw / 2, fy - (az - 10) * T, aw, ad);
      ctx.fillStyle = acc0; ctx.fillRect(d.x - aw / 2, fy - az * T, aw, ad);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = -aw / 2; i < aw / 2; i += 12) ctx.fillRect(d.x + i, fy - az * T, 6, ad);
      ctx.fillStyle = shadeHex(acc0, -40); ctx.fillRect(d.x - aw / 2, fy - az * T + ad, aw, Math.max(2, 5 * T));
      ctx.fillStyle = '#ffd36b'; circle(ctx, d.x, fy - (az - 6) * T + ad, 3.5); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(b.x, fy - 5 * T, b.w, 5 * T);
  }
  ctx.save(); lift(Hh);
  ctx.drawImage(b.canvas, b.x - 8, b.y - 8, b.w + 16, b.h + 16);
  // 출입구 차양 (어떤 시점에서도 입구가 보이도록)
  const acc = b.region && (b.region.biome === 'city' || b.region.biome === 'port') ? '#e74c3c' : b.region && b.region.biome === 'military' ? '#f1c40f' : '#f5f0e6';
  for (const d of b.doors) {
    if (T > 1e-3 && d.ny > 0.5) continue;   // 2.5D: 남쪽 문 차양은 벽면의 문 위에 그림
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.atan2(d.ny, d.nx) - Math.PI / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-38, 2, 76, 20);
    ctx.fillStyle = acc; ctx.fillRect(-36, 0, 72, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = -36; i < 36; i += 12) ctx.fillRect(i, 0, 6, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-36, 15, 72, 3);
    ctx.fillStyle = '#ffd36b'; circle(ctx, 0, 24, 3.5); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
