/**
 * Hero Video Scroll Scrubbing — Canvas-based
 *
 * Pre-renders all video frames into an array of ImageBitmap objects,
 * then paints the correct frame to a canvas on every scroll tick.
 * This eliminates seek-lag entirely since frames are already decoded in RAM.
 */

(function () {
    'use strict';

    const video = document.getElementById('heroVideo');
    const wrapper = document.querySelector('.hero-scroll-wrapper');
    const scrollHint = document.getElementById('scrollHint');
    const phases = document.querySelectorAll('.hero-phase');

    if (!video || !wrapper) return;

    // 30 frames over 10s = one frame every ~333ms — imperceptible difference
    // vs 90 frames but captures ~3x faster
    const TOTAL_FRAMES = 30;

    // Text phase breakpoints (scroll progress 0→1)
    const phaseBreakpoints = [0, 0.15, 0.45, 0.75];

    // Replace the <video> element with a <canvas> once frames are captured
    let canvas, ctx, frames = [], frameCount = 0;

    function setActivePhase(index) {
        phases.forEach((p, i) => p.classList.toggle('active', i === index));
    }

    function getScrollProgress() {
        const wrapperTop = wrapper.getBoundingClientRect().top + window.scrollY;
        const scrollable = wrapper.offsetHeight - window.innerHeight;
        const scrolled = window.scrollY - wrapperTop;
        return Math.max(0, Math.min(1, scrolled / scrollable));
    }

    function drawFrame(index) {
        if (!ctx || !frames[index]) return;
        ctx.drawImage(frames[index], 0, 0, canvas.width, canvas.height);
    }

    function onScroll() {
        const progress = getScrollProgress();

        // Draw the correct pre-rendered frame
        const frameIndex = Math.min(Math.round(progress * (frameCount - 1)), frameCount - 1);
        drawFrame(frameIndex);

        // Active text phase
        let activeIndex = phaseBreakpoints.length - 1;
        for (let i = 0; i < phaseBreakpoints.length; i++) {
            if (progress < phaseBreakpoints[i]) {
                activeIndex = i - 1;
                break;
            }
        }
        setActivePhase(Math.max(0, activeIndex));

        // Hide scroll hint after first scroll
        scrollHint.style.opacity = progress > 0.02 ? '0' : '1';
    }

    // Capture frames by seeking the video and snapshotting to ImageBitmap
    async function captureFrames(duration) {
        const captured = [];
        // Capture at half resolution — visually identical at display size, decodes faster
        const W = Math.round((video.videoWidth || 1280) / 2);
        const H = Math.round((video.videoHeight || 720) / 2);
        const offscreen = document.createElement('canvas');
        offscreen.width = W;
        offscreen.height = H;
        const offCtx = offscreen.getContext('2d');

        for (let i = 0; i < TOTAL_FRAMES; i++) {
            const t = (i / (TOTAL_FRAMES - 1)) * duration;
            await seekTo(video, t);
            offCtx.drawImage(video, 0, 0, W, H);
            // createImageBitmap without options is fastest
            captured.push(await createImageBitmap(offscreen));
        }
        return captured;
    }

    function seekTo(vid, time) {
        return new Promise((resolve) => {
            const onSeeked = () => {
                vid.removeEventListener('seeked', onSeeked);
                resolve();
            };
            vid.addEventListener('seeked', onSeeked);
            vid.currentTime = time;
        });
    }

    async function init() {
        // Pause video immediately
        video.pause();
        video.currentTime = 0;

        const duration = video.duration;
        if (!duration || isNaN(duration)) return;

        canvas = document.createElement('canvas');
        ctx = canvas.getContext('2d');
        canvas.width = Math.round((video.videoWidth || 1280) / 2);
        canvas.height = Math.round((video.videoHeight || 720) / 2);

        // Swap video → canvas in the same container
        const col = document.getElementById('heroVideoCol');
        col.insertBefore(canvas, video);
        video.style.display = 'none';

        // Capture all frames (async — takes a second or two)
        frames = await captureFrames(duration);
        frameCount = frames.length;

        // Draw first frame immediately
        drawFrame(0);

        // Signal that frames are ready — hides the page loader
        window.dispatchEvent(new Event('hero-ready'));

        // Wire up scroll
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    onScroll();
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });

        // Initial draw
        onScroll();
    }

    // Wait for video metadata + enough data to seek
    function waitAndInit() {
        if (video.readyState >= 2) {
            init();
        } else {
            video.addEventListener('canplay', init, { once: true });
        }
    }

    if (video.readyState >= 2) {
        init();
    } else {
        video.addEventListener('canplay', waitAndInit, { once: true });
    }
})();
