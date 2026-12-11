import React from 'react';
import {AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Slide, Item, LIME, NAVY, FONT} from './Reel';

// Versi bersih: gambar terpilih + tajuk atas. Tiada muzik, label, kaunter atau kad.
// Intro: logo MBK Pickle Flux berpusing (3D) pada latar hitam, kemudian pudar ke gambar pertama.
export const CLEAN_DUR = 90; // 3s setiap gambar
// Tepi bawah tajuk = 2/16 daripada ketinggian video (1920 x 2/16 = 240px dari dasar)
export const TITLE_BOTTOM = (1920 * 2) / 16;
export const VID_DUR = 120; // selitan video 4s
export const LOGO_HOLD = 54; // logo penuh sehingga frame ini
export const LOGO_FADE = 12; // pudar ke gambar pertama
export const INTRO = LOGO_HOLD; // gambar pertama bermula di sini (di bawah penutup logo)
export const END_FADE = 10; // pudar ke kad penutup (bertindih dengan gambar terakhir)
export const END_HOLD = 75; // kad penutup logo, 2.5s

const LogoCover: React.FC = () => {
  const f = useCurrentFrame();
  const spin = Easing.out(Easing.cubic)(Math.min(1, f / 46));
  const rot = 540 * (1 - spin); // 1.5 pusingan, berhenti menghadap depan
  const sc = 0.55 + 0.45 * Easing.out(Easing.cubic)(Math.min(1, f / 40)) + (f > 46 ? 0.02 * Math.sin((f - 46) / 3) * Math.max(0, 1 - (f - 46) / 14) : 0);
  const appear = Math.min(1, f / 6);
  const cover = interpolate(f, [LOGO_HOLD, LOGO_HOLD + LOGO_FADE], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const exit = interpolate(f, [LOGO_HOLD, LOGO_HOLD + LOGO_FADE], [1, 1.18], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (cover <= 0) return null;
  return (
    <AbsoluteFill style={{background: '#000', opacity: cover, isolation: 'isolate', perspective: 1600, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{position: 'absolute', width: 1100, height: 1100, borderRadius: 550, background: 'radial-gradient(circle, rgba(215,242,58,0.20) 0%, rgba(215,242,58,0) 65%)', opacity: appear * Math.min(1, spin + 0.2)}} />
      <Img
        src={staticFile('logo/mbk-pickle-flux.jpg')}
        style={{width: 960, height: 960, mixBlendMode: 'screen', opacity: appear, transform: `scale(${sc * exit}) rotateY(${rot}deg)`}}
      />
    </AbsoluteFill>
  );
};

export type Interlude = {kind: 'wide'; clip: string} | {kind: 'stack'; top: string; bottom: string} | {kind: 'pair'; top: string; bottom: string};
export type Closing = {kind: 'closing'; variant: 'tamat' | 'tahniah' | 'terima' | 'johan' | 'winner'; dur: number; photo?: string; clip?: string; dir?: string; ratio?: number; rank?: string; team?: string; prize?: string};
export type Entry = Item | Interlude | Closing;
const isClosing = (e: Entry): e is Closing => (e as Closing).kind === 'closing';
const isInterlude = (e: Entry): e is Interlude => {
  const k = (e as Interlude).kind;
  return k === 'wide' || k === 'stack' || k === 'pair';
};
export const PAIR_DUR = 150; // dua gambar berlapis 5s
export const durOf = (e: Entry) => (isClosing(e) ? e.dur : isInterlude(e) ? (e.kind === 'pair' ? PAIR_DUR : VID_DUR) : (e as Item).dur ?? CLEAN_DUR);
export const totalOf = (items: Entry[]) => items.reduce((a, e) => a + durOf(e), 0);

const Flash: React.FC<{peak?: number}> = ({peak = 0.6}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: 'white', opacity: interpolate(f, [0, 6], [peak, 0], {extrapolateRight: 'clamp'}), pointerEvents: 'none'}} />;
};

// Klip kamera landskap 16:9: dipaparkan dalam jalur lebar penuh (tiada pemotongan), latar = klip sama dikaburkan.
const BlurBg: React.FC<{clip: string}> = ({clip}) => (
  <OffthreadVideo src={staticFile(`clips/${clip}.mp4`)} muted style={{position: 'absolute', left: -240, top: -60, width: 1560, height: 2040, objectFit: 'cover', filter: 'blur(40px) brightness(0.5) saturate(1.3)'}} />
);

const WideSlide: React.FC<{clip: string}> = ({clip}) => {
  const f = useCurrentFrame();
  const t = Easing.out(Easing.cubic)(Math.min(1, f / 14));
  const z = interpolate(f, [0, VID_DUR], [1, 1.05]);
  return (
    <AbsoluteFill style={{background: NAVY, overflow: 'hidden'}}>
      <BlurBg clip={clip} />
      <div style={{position: 'absolute', left: 0, top: 656, width: 1080, height: 608, overflow: 'hidden', transform: `scale(${(0.92 + 0.08 * t) * z})`, opacity: t, boxShadow: '0 30px 90px rgba(0,0,0,0.6)'}}>
        <OffthreadVideo src={staticFile(`clips/${clip}.mp4`)} muted style={{width: 1080, height: 608}} />
      </div>
      <div style={{position: 'absolute', left: 0, top: 650, width: 1080 * t, height: 4, background: LIME}} />
      <div style={{position: 'absolute', right: 0, top: 1264, width: 1080 * t, height: 4, background: LIME}} />
      <Flash />
    </AbsoluteFill>
  );
};

const StackSlide: React.FC<{top: string; bottom: string}> = ({top, bottom}) => {
  const f = useCurrentFrame();
  const t = Easing.out(Easing.cubic)(Math.min(1, f / 16));
  const t2 = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (f - 8) / 16)));
  const box = (clip: string, y: number, dx: number, p: number) => (
    <div style={{position: 'absolute', left: 0, top: y, width: 1080, height: 608, overflow: 'hidden', transform: `translateX(${(1 - p) * dx}px)`, boxShadow: '0 20px 70px rgba(0,0,0,0.55)'}}>
      <OffthreadVideo src={staticFile(`clips/${clip}.mp4`)} muted style={{width: 1080, height: 608}} />
    </div>
  );
  return (
    <AbsoluteFill style={{background: NAVY, overflow: 'hidden'}}>
      <BlurBg clip={top} />
      <AbsoluteFill style={{background: 'rgba(4,10,35,0.35)'}} />
      {box(top, 290, -1080, t)}
      {box(bottom, 942, 1080, t2)}
      <div style={{position: 'absolute', left: 0, top: 898, width: 1080 * t, height: 4, background: LIME}} />
      <div style={{position: 'absolute', right: 0, top: 1550, width: 1080 * t2, height: 4, background: LIME}} />
      <Flash peak={0.5} />
    </AbsoluteFill>
  );
};

// Dua gambar pegun landskap (3:2) berlapis, masuk dari kiri dan kanan; latar = gambar atas dikaburkan.
const PairSlide: React.FC<{top: string; bottom: string}> = ({top, bottom}) => {
  const f = useCurrentFrame();
  const t = Easing.out(Easing.cubic)(Math.min(1, f / 16));
  const t2 = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (f - 8) / 16)));
  const z = interpolate(f, [0, VID_DUR], [1, 1.04]);
  const box = (src: string, y: number, dx: number, p: number, zz: number) => (
    <div style={{position: 'absolute', left: 0, top: y, width: 1080, height: 720, overflow: 'hidden', transform: `translateX(${(1 - p) * dx}px)`, boxShadow: '0 20px 70px rgba(0,0,0,0.55)'}}>
      <Img src={staticFile(`photos-hd/${src}`)} style={{width: 1080, height: 720, objectFit: 'cover', transform: `scale(${zz})`}} />
    </div>
  );
  return (
    <AbsoluteFill style={{background: NAVY, overflow: 'hidden'}}>
      <Img src={staticFile(`photos-hd/${top}`)} style={{position: 'absolute', left: -240, top: -60, width: 1560, height: 2040, objectFit: 'cover', filter: 'blur(40px) brightness(0.45) saturate(1.3)'}} />
      <AbsoluteFill style={{background: 'rgba(4,10,35,0.3)'}} />
      {box(top, 100, -1080, t, z)}
      {box(bottom, 850, 1080, t2, 2 - z)}
      <div style={{position: 'absolute', left: 0, top: 820 , width: 1080 * t, height: 4, background: LIME}} />
      <div style={{position: 'absolute', right: 0, top: 1570, width: 1080 * t2, height: 4, background: LIME}} />
      <Flash peak={0.45} />
    </AbsoluteFill>
  );
};

// ---- Babak penutup liga: TAMAT -> TAHNIAH (4 pasukan layak) -> TERIMA KASIH (semua pasukan) ----
const rise = (f: number, d: number) => {
  const t = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (f - d) / 16)));
  return {opacity: t, transform: `translateY(${(1 - t) * 60}px)`};
};

const Confetti: React.FC = () => {
  const f = useCurrentFrame();
  const colors = [LIME, '#FFFFFF', '#7FD1FF', LIME];
  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      {Array.from({length: 64}).map((_, i) => {
        const x = (i * 137.5) % 1080;
        const sp = 5 + (i % 7);
        const y = ((f * sp * 1.1 + i * 97) % 2200) - 140;
        const rot = f * (2 + (i % 5)) + i * 31;
        const w = 12 + (i % 4) * 5;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: w * 1.9, background: colors[i % 4], opacity: 0.9, borderRadius: 3, transform: `rotate(${rot}deg)`}} />;
      })}
    </AbsoluteFill>
  );
};

const WinnerSlide: React.FC<{c: Closing}> = ({c}) => {
  const f = useCurrentFrame();
  const H = 1080 * (c.ratio ?? 1.7778);
  const z = interpolate(f, [0, c.dur], [1, 1.06]);
  const up = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (f - 6) / 16)));
  return (
    <AbsoluteFill style={{background: NAVY, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '50% 70%'}}>
        <Img src={staticFile(`winners/${c.photo}`)} style={{position: 'absolute', left: 0, top: H > 1920 ? 1920 - H : (1920 - H) / 2, width: 1080, height: H}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 560, background: 'linear-gradient(rgba(4,10,35,0), rgba(4,10,35,0.88))'}} />
      <div style={{position: 'absolute', left: 56, bottom: 240, fontFamily: FONT, color: 'white', opacity: up, transform: `translateY(${(1 - up) * 40}px)`}}>
        <div style={{fontSize: 96, fontWeight: 900, letterSpacing: 2, lineHeight: 1, color: LIME}}>{c.rank}</div>
        <div style={{fontSize: 48, fontWeight: 800, letterSpacing: 2, marginTop: 8}}>{c.team}</div>
      </div>
      <Flash peak={0.4} />
    </AbsoluteFill>
  );
};

const ClosingCard: React.FC<{c: Closing}> = ({c}) => {
  const f = useCurrentFrame();
  if (c.variant === 'winner') return <WinnerSlide c={c} />;
  const common = {fontFamily: FONT, color: 'white', textAlign: 'center' as const, position: 'absolute' as const, left: 0, right: 0};
  const bar = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (f - 14) / 20)));
  return (
    <AbsoluteFill style={{background: NAVY, overflow: 'hidden'}}>
      {c.variant === 'johan' && c.photo ? (
        <>
          <Img src={staticFile(`winners/${c.photo}`)} style={{position: 'absolute', left: -60, top: -60, width: 1200, height: 2133, objectFit: 'cover', filter: 'blur(34px) brightness(0.4) saturate(1.2)'}} />
          <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(215,242,58,0.18), rgba(4,10,35,0.6) 72%)'}} />
        </>
      ) : c.photo ? (
        <Slide it={{src: c.photo, layout: 'contain', fx: 0.5, chapter: ''}} k={0} dur={c.dur} photoDir={c.dir ?? 'photos-hd'} />
      ) : (
        <>
          <OffthreadVideo src={staticFile(`clips/${c.clip}.mp4`)} muted style={{position: 'absolute', left: -240, top: -60, width: 1560, height: 2040, objectFit: 'cover', filter: 'blur(36px) brightness(0.42) saturate(1.3)'}} />
          <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(215,242,58,0.16), rgba(4,10,35,0.55) 70%)'}} />
        </>
      )}
      <AbsoluteFill style={{background: 'linear-gradient(rgba(4,10,35,0.82) 0%, rgba(4,10,35,0) 30%, rgba(4,10,35,0) 70%, rgba(4,10,35,0.82) 100%)'}} />
      {c.variant === 'tamat' && (
        <>
          <div style={{...common, top: 170, fontSize: 250, fontWeight: 900, letterSpacing: -6, lineHeight: 1, ...rise(f, 4)}}>TAMAT</div>
          <div style={{...common, top: 430, fontSize: 74, fontWeight: 900, letterSpacing: 6, color: LIME, ...rise(f, 12)}}>PERLAWANAN LIGA</div>
          <div style={{position: 'absolute', left: 540 - 260 * bar, top: 540, width: 520 * bar, height: 6, borderRadius: 3, background: LIME}} />
        </>
      )}
      {c.variant === 'tahniah' && (
        <>
          <Confetti />
          <div style={{...common, top: 330, fontSize: 190, fontWeight: 900, letterSpacing: -4, lineHeight: 1, ...rise(f, 2)}}>TAHNIAH!</div>
          <div style={{...common, top: 520, fontSize: 480, fontWeight: 900, lineHeight: 1, color: LIME, textShadow: '0 12px 50px rgba(0,0,0,0.5)', ...rise(f, 10)}}>4</div>
          <div style={{...common, top: 1040, fontSize: 70, fontWeight: 900, letterSpacing: 2, lineHeight: 1.1, ...rise(f, 18)}}>PASUKAN LAYAK KE</div>
          <div style={{...common, top: 1130, fontSize: 70, fontWeight: 900, letterSpacing: 2, lineHeight: 1.1, color: LIME, ...rise(f, 24)}}>PUSINGAN SETERUSNYA</div>
        </>
      )}
      {c.variant === 'johan' && (
        <>
          <Confetti />
          <div style={{...common, top: 200, fontSize: 150, fontWeight: 900, letterSpacing: -2, lineHeight: 1, ...rise(f, 2)}}>TAHNIAH!</div>
          <div style={{...common, top: 400, fontSize: 250, fontWeight: 900, letterSpacing: -4, lineHeight: 1, color: LIME, textShadow: '0 14px 60px rgba(0,0,0,0.55)', ...rise(f, 10)}}>{c.rank}</div>
          <div style={{...common, top: 800, fontSize: 82, fontWeight: 900, letterSpacing: 2, lineHeight: 1.1, ...rise(f, 20)}}>{c.team}</div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 960, display: 'flex', justifyContent: 'center', ...rise(f, 30)}}>
            <div style={{background: LIME, color: NAVY, fontWeight: 900, fontSize: 70, letterSpacing: 3, padding: '14px 44px', borderRadius: 60}}>{c.prize}</div>
          </div>
        </>
      )}
      {c.variant === 'terima' && (
        <>
          <div style={{...common, top: 130, fontSize: 150, fontWeight: 900, letterSpacing: 6, lineHeight: 1, ...rise(f, 4)}}>TERIMA</div>
          <div style={{...common, top: 270, fontSize: 250, fontWeight: 900, letterSpacing: -4, lineHeight: 1, color: LIME, ...rise(f, 12)}}>KASIH</div>
          <div style={{...common, top: 1500, fontSize: 60, fontWeight: 800, letterSpacing: 2, lineHeight: 1.2, ...rise(f, 22)}}>KEPADA SEMUA PASUKAN</div>
          <div style={{...common, top: 1575, fontSize: 60, fontWeight: 800, letterSpacing: 2, lineHeight: 1.2, color: LIME, ...rise(f, 28)}}>YANG BERTANDING</div>
        </>
      )}
      <Flash peak={0.55} />
    </AbsoluteFill>
  );
};

const BG_END = '#F7F7F7';
const EndCard: React.FC = () => {
  const f = useCurrentFrame(); // 0 = mula pudar ke putih
  const bg = interpolate(f, [0, END_FADE], [0, 1], {extrapolateRight: 'clamp'});
  const pop = (d: number) => {
    const t = Math.min(1, Math.max(0, (f - END_FADE - d) / 16));
    return {opacity: t, transform: `translateY(${(1 - Easing.out(Easing.cubic)(t)) * 40}px) scale(${0.94 + 0.06 * Easing.out(Easing.cubic)(t)})`};
  };
  const line = Math.min(1, Math.max(0, (f - END_FADE - 8) / 14));
  return (
    <AbsoluteFill style={{background: BG_END, opacity: bg, isolation: 'isolate', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 0}}>
      <div style={{width: 470, display: 'flex', justifyContent: 'center', mixBlendMode: 'multiply', ...pop(0)}}>
        <Img src={staticFile('logo/kesumba-putih.png')} style={{width: 440, height: 440 * 516 / 484}} />
      </div>
      <div style={{width: 3, height: 560 * line, background: 'rgba(7,20,58,0.18)', borderRadius: 2}} />
      <div style={{width: 470, display: 'flex', justifyContent: 'center', mixBlendMode: 'multiply', ...pop(6)}}>
        <Img src={staticFile('logo/mbk-kuantan.jpg')} style={{width: 440, height: 440 * 842 / 595}} />
      </div>
    </AbsoluteFill>
  );
};

export const CleanReel: React.FC<{items: Entry[]}> = ({items}) => {
  const f = useCurrentFrame();
  const endStart = INTRO + totalOf(items) - END_FADE;
  let off = 0;
  let pk = 0;
  // tajuk bawah dihilangkan apabila babak penutup liga bermula
  let closeAt = endStart;
  { let t = INTRO; for (const e of items) { if (isClosing(e)) { closeAt = Math.min(closeAt, t - 6); break; } t += durOf(e); } }
  const titleIn = interpolate(f, [LOGO_HOLD, LOGO_HOLD + LOGO_FADE], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * interpolate(f, [closeAt, closeAt + 8], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: NAVY, fontFamily: FONT, color: 'white'}}>
      {items.map((it, k) => {
        const from = INTRO + off;
        const d = durOf(it);
        off += d;
        let body: React.ReactNode;
        if (isClosing(it)) body = <ClosingCard c={it} />;
        else if (isInterlude(it)) body = it.kind === 'wide' ? <WideSlide clip={it.clip} /> : it.kind === 'stack' ? <StackSlide top={it.top} bottom={it.bottom} /> : <PairSlide top={it.top} bottom={it.bottom} />;
        else body = <Slide it={it as Item} k={pk++} dur={d} photoDir="photos-hd" />;
        return (
          <Sequence key={k} from={from} durationInFrames={d} name={isClosing(it) ? `Penutup ${it.variant}` : isInterlude(it) ? `Video ${k + 1}` : `${k + 1} ${(it as Item).src}`}>
            {body}
          </Sequence>
        );
      })}
      <div style={{opacity: titleIn}}>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 560, background: 'linear-gradient(rgba(4,10,35,0), rgba(4,10,35,0.85))'}} />
        <div style={{position: 'absolute', left: 56, bottom: TITLE_BOTTOM, display: 'flex', alignItems: 'center', gap: 20}}>
          <div style={{width: 34, height: 34, borderRadius: 17, background: LIME, boxShadow: '0 0 0 6px rgba(215,242,58,0.25)'}} />
          <div>
            <div style={{fontSize: 33, fontWeight: 800, letterSpacing: 2.5, lineHeight: 1.1}}>KEJOHANAN PICKLEBALL BERPASUKAN</div>
            <div style={{fontSize: 25, fontWeight: 600, letterSpacing: 2, opacity: 0.82, marginTop: 6}}>PIALA DATUK BANDAR KUANTAN 2026</div>
          </div>
        </div>
      </div>
      <Sequence from={endStart} durationInFrames={END_FADE + END_HOLD} name="Kad penutup">
        <EndCard />
      </Sequence>
      <LogoCover />
    </AbsoluteFill>
  );
};
